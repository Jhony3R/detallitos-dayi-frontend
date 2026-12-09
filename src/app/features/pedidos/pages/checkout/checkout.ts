import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom, forkJoin } from 'rxjs';
import { mensajeError } from '../../../../core/api/api-error';
import { ToastService } from '../../../../core/ui/toast.service';
import { HORAS_ENTREGA, horaParaApi, hoyIso, sumarDias } from '../../../../core/util/fechas';
import { SolesPipe } from '../../../../shared/pipes/soles.pipe';
import { ApiAssetDirective } from '../../../../shared/ui/api-asset.directive';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { Modal } from '../../../../shared/ui/modal';
import { CatalogoService } from '../../../catalogo-productos/data/catalogo.service';
import { maximoPedidoProducto } from '../../../catalogo-productos/data/catalogo.models';
import { Cliente, Direccion } from '../../../clientes/data/clientes.models';
import { estadoRevisionPago, MedioPago } from '../../../pagos/data/pagos.models';
import { CarritoService, subtotalItem } from '../../data/carrito.service';
import { CuentaClienteService } from '../../data/cuenta-cliente.service';
import { Pedido } from '../../data/pedidos.models';
import { LegalService, Terminos } from '../../../legal/data/legal.service';

/** Medios que necesitan número de operación y comprobante. */
const MEDIOS_CON_COMPROBANTE = ['YAPE', 'PLIN', 'TRANSFERENCIA'];

/**
 * Checkout en dos pasos:
 *  1. datos del cliente y programación de la entrega (R1.2, R6.1)
 *  2. pago del adelanto del 50 % (R4.1, R4.2)
 */
@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, FormsModule, RouterLink, SolesPipe, ApiAssetDirective, EstadoVacio, Modal],
  templateUrl: './checkout.html',
})
export class Checkout implements OnInit {
  private readonly cuenta = inject(CuentaClienteService);
  protected readonly carrito = inject(CarritoService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly legal = inject(LegalService);
  private readonly catalogo = inject(CatalogoService);

  protected readonly horas = HORAS_ENTREGA;
  protected readonly hoy = hoyIso();
  protected readonly subtotal = (item: import('../../data/carrito.service').ItemCarrito) =>
    (/ramo.*rosa|rosa.*ramo/i.test(item.nombre) ? 5 * (item.numeroRosas ?? 12) * item.cantidad : subtotalItem(item));
  protected readonly totalEstimado = computed(() => this.carrito.total());
  protected readonly adelantoEstimado = computed(() => Math.round(this.totalEstimado() * 50) / 100);

  protected readonly paso = signal<1 | 2>(1);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly cliente = signal<Cliente | null>(null);
  protected readonly medios = signal<MedioPago[]>([]);
  protected readonly terminos = signal<Terminos | null>(null);
  protected readonly aceptaTerminos = signal(false);
  protected readonly modalidad = signal<'DOMICILIO' | 'PUNTO_ACORDADO'>('DOMICILIO');
  protected readonly distritos = ['Ayacucho', 'San Juan Bautista', 'Carmen Alto', 'Jesús Nazareno', 'Andrés Avelino Cáceres Dorregaray'];
  protected readonly procesando = signal(false);
  protected readonly progreso = signal('');

  protected readonly idDireccion = signal<number | null>(null);
  protected readonly nuevaDireccion = signal(false);
  protected readonly guardandoDireccion = signal(false);

  protected readonly medio = signal<MedioPago | null>(null);
  protected readonly comprobante = signal<File | null>(null);
  protected readonly comprobantePreview = signal<string | null>(null);
  protected readonly mostrarComprobante = signal(false);
  protected readonly errorComprobante = signal<string | null>(null);

  protected readonly direccionesActivas = computed(() => (this.cliente()?.direcciones ?? []).filter((d) => d.activo));
  protected readonly direccionElegida = computed<Direccion | null>(
    () => this.direccionesActivas().find((d) => d.idDireccionCliente === this.idDireccion()) ?? null,
  );
  protected readonly pideComprobante = computed(() =>
    MEDIOS_CON_COMPROBANTE.includes((this.medio()?.nombre ?? '').toUpperCase()),
  );
  protected esMedioQr(nombre: string): boolean {
    const n = nombre.toUpperCase();
    return n.includes('YAPE') || n.includes('PLIN');
  }
  protected esCuentaBcp(nombre: string): boolean {
    return nombre.toUpperCase().includes('CUENTA BCP');
  }

  protected readonly formDireccion = this.fb.nonNullable.group({
    direccion: ['', [Validators.required, Validators.maxLength(255)]],
    referencia: ['', Validators.maxLength(255)],
    distrito: ['', Validators.required],
  });

  protected readonly formEntrega = this.fb.nonNullable.group({
    fechaEntrega: [sumarDias(hoyIso(), 1), Validators.required],
    horaAproximada: ['13:00', Validators.required],
    observaciones: ['', Validators.maxLength(255)],
    puntoEntrega: ['', Validators.maxLength(255)],
  });

  protected readonly formPago = this.fb.nonNullable.group({
    numeroOperacion: ['', Validators.maxLength(50)],
  });

  ngOnInit(): void {
    if (this.carrito.vacio()) {
      void this.router.navigateByUrl('/carrito');
      return;
    }
    forkJoin({ cliente: this.cuenta.perfil(), medios: this.cuenta.mediosPago(), terminos: this.legal.terminosVigentes() }).subscribe({
      next: ({ cliente, medios, terminos }) => {
        this.cliente.set(cliente);
        this.medios.set(medios.filter((m) => m.activo));
        this.terminos.set(terminos);
        const principal = cliente.direcciones.find((d) => d.activo && d.esPrincipal) ?? cliente.direcciones.find((d) => d.activo);
        this.idDireccion.set(principal?.idDireccionCliente ?? null);
        this.nuevaDireccion.set(!principal);
        this.cargando.set(false);
      },
      error: (e) => {
        this.errorCarga.set(mensajeError(e, 'No se pudieron cargar tus datos'));
        this.cargando.set(false);
      },
    });
  }

  protected guardarDireccion(): void {
    if (this.formDireccion.invalid) {
      this.formDireccion.markAllAsTouched();
      return;
    }
    const v = this.formDireccion.getRawValue();
    this.guardandoDireccion.set(true);
    this.cuenta
      .agregarDireccion({
        direccion: v.direccion.trim(),
        referencia: v.referencia.trim() || null,
        distrito: v.distrito,
        latitud: null,
        longitud: null,
        esPrincipal: this.direccionesActivas().length === 0,
      })
      .subscribe({
        next: (d) => {
          this.cliente.update((c) => (c ? { ...c, direcciones: [...c.direcciones, d] } : c));
          this.idDireccion.set(d.idDireccionCliente);
          this.nuevaDireccion.set(false);
          this.formDireccion.reset();
          this.guardandoDireccion.set(false);
          this.toast.exito('Dirección guardada.');
        },
        error: (e) => {
          this.toast.error(e, 'No se pudo guardar la dirección');
          this.guardandoDireccion.set(false);
        },
      });
  }

  protected seleccionarDireccion(id: number): void { this.idDireccion.set(id); }
  protected nuevaDireccionForm(): void { this.formDireccion.reset();this.nuevaDireccion.set(true); }

  protected irAlPago(): void {
    if (this.modalidad() === 'DOMICILIO') {
      if (!this.idDireccion()) {
        this.toast.info('Elige o registra una dirección de entrega.');
        return;
      }
      if (!this.distritos.includes(this.direccionElegida()?.distrito ?? '')) {
        this.toast.info('La dirección debe tener uno de los distritos admitidos para el envío a domicilio.');
        return;
      }
    }
    const f = this.formEntrega.getRawValue();
    if (this.modalidad() === 'PUNTO_ACORDADO' && !f.puntoEntrega.trim()) {
      this.toast.info('Indica el punto de entrega acordado.');
      return;
    }
    if (this.formEntrega.invalid || f.fechaEntrega < this.hoy) {
      this.formEntrega.markAllAsTouched();
      this.toast.info('Revisa la fecha y la hora de entrega.');
      return;
    }
    this.paso.set(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected elegirComprobante(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0] ?? null;
    entrada.value = '';
    this.errorComprobante.set(null);
    if (!archivo) {
      return;
    }
    if (!['image/jpeg', 'image/png'].includes(archivo.type)) {
      this.errorComprobante.set('El comprobante debe ser una captura JPG o PNG.');
      return;
    }
    if (archivo.size > 5 * 1024 * 1024) {
      this.errorComprobante.set('El archivo supera los 5 MB.');
      return;
    }
    this.comprobante.set(archivo);
    const lector = new FileReader();
    lector.onload = () => this.comprobantePreview.set(typeof lector.result === 'string' ? lector.result : null);
    lector.onerror = () => this.toast.error('No se pudo generar la vista previa de la imagen.');
    lector.readAsDataURL(archivo);
  }

  protected quitarComprobante(): void {
    this.comprobante.set(null);
    this.comprobantePreview.set(null);
    this.mostrarComprobante.set(false);
  }

  /** Crea el pedido, sube imágenes, programa la entrega y registra el adelanto. */
  protected async confirmar(): Promise<void> {
    const medio = this.medio();
    const numeroOperacion = this.formPago.getRawValue().numeroOperacion.trim();
    if (!medio) {
      this.toast.info('Elige un medio de pago.');
      return;
    }
    if (this.pideComprobante() && (!numeroOperacion || !this.comprobante())) {
      this.toast.info('Ingresa el número de operación y adjunta la captura del comprobante.');
      return;
    }

    this.procesando.set(true);
    const entrega = this.formEntrega.getRawValue();
    let pedido: Pedido | null = null;
    try {
      this.progreso.set('Verificando disponibilidad…');
      const idsProductos = [...new Set(this.carrito.items().map((item) => item.idProducto))];
      const productos = await firstValueFrom(forkJoin(idsProductos.map((id) => this.catalogo.producto(id))));
      this.carrito.actualizarLimitesStock(
        productos.map((producto) => ({
          idProducto: producto.idProducto,
          cantidadMaximaPedido: maximoPedidoProducto(producto),
        })),
      );
      const productosExcedidos = this.carrito.productosConExcesoStock();
      if (productosExcedidos.length > 0) {
        this.procesando.set(false);
        this.toast.info(`El stock cambió para: ${productosExcedidos.join(', ')}. Ajusta las cantidades en el carrito.`);
        return;
      }

      const items = this.carrito.items();
      this.progreso.set('Registrando tu pedido…');
      pedido = await firstValueFrom(
        this.cuenta.crearPedido(entrega.observaciones.trim() || null, this.carrito.detallesParaPedido(), this.terminos()!.version),
      );

      this.progreso.set('Subiendo imágenes de referencia…');
      for (let i = 0; i < items.length; i++) {
        const archivo = this.carrito.archivoDe(items[i].uid);
        const detalle = pedido.detalles[i];
        if (archivo && detalle) {
          await firstValueFrom(this.cuenta.subirImagenReferencia(pedido.idPedido, detalle.idDetallePedido, archivo));
        }
      }

      this.progreso.set('Programando la entrega…');
      await firstValueFrom(
        this.cuenta.programarEntrega(pedido.idPedido, {
          modalidad: this.modalidad(),
          idDireccionCliente: this.modalidad() === 'DOMICILIO' ? this.idDireccion() : null,
          puntoEntrega: this.modalidad() === 'PUNTO_ACORDADO' ? entrega.puntoEntrega.trim() : null,
          fechaEntrega: entrega.fechaEntrega,
          horaAproximada: horaParaApi(entrega.horaAproximada),
          observaciones: entrega.observaciones.trim() || null,
        }),
      );

      this.progreso.set('Registrando el adelanto…');
      let comprobanteRuta: string | null = null;
      const archivoComprobante = this.comprobante();
      if (archivoComprobante) {
        comprobanteRuta = (await firstValueFrom(this.cuenta.subirComprobante(archivoComprobante))).ruta;
      }
      const pago = await firstValueFrom(
        this.cuenta.registrarPago(pedido.idPedido, {
          idMedioPago: medio.idMedioPago,
          tipoPago: 'ADELANTO',
          // El monto lo calcula el backend (50 % del total); no se confía en el del navegador
          monto: pedido.montoAdelanto,
          numeroOperacion: numeroOperacion || null,
          comprobanteRuta,
          observaciones: null,
        }),
      );

      this.carrito.vaciar();
      this.toast.exito(
        estadoRevisionPago(pago) === 'PENDIENTE_REVISION'
          ? `Tu pedido ${pedido.codigoPedido} fue registrado. El adelanto está pendiente de revisión y aún no se descontará del saldo.`
          : `¡Listo! Tu pedido ${pedido.codigoPedido} fue registrado.`,
      );
      void this.router.navigate(['/mis-pedidos', pedido.idPedido]);
    } catch (e) {
      this.procesando.set(false);
      if (pedido) {
        // El pedido ya existe: el resto se completa desde "Mis pedidos"
        this.carrito.vaciar();
        this.toast.error(
          `Tu pedido ${pedido.codigoPedido} se registró, pero falló un paso: ${mensajeError(e)}. Puedes completarlo desde Mis pedidos.`,
        );
        void this.router.navigate(['/mis-pedidos', pedido.idPedido]);
      } else {
        this.toast.error(e, 'No se pudo registrar el pedido');
      }
    }
  }
}

import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { mensajeError } from '../../../../core/api/api-error';
import { ToastService } from '../../../../core/ui/toast.service';
import { SolesPipe } from '../../../../shared/pipes/soles.pipe';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { InsigniaEstado } from '../../../../shared/ui/insignia-estado';
import { Modal } from '../../../../shared/ui/modal';
import { FiltroCaracteresDirective } from '../../../../shared/ui/filtro-caracteres.directive';
import { elementosPagina, Paginacion } from '../../../../shared/ui/paginacion';
import { Pedido } from '../../../pedidos/data/pedidos.models';
import { PedidosService } from '../../../pedidos/data/pedidos.service';
import { Cliente, ClienteRequest } from '../../data/clientes.models';
import { ClientesService } from '../../data/clientes.service';
import { SelectorMapa } from '../../../../shared/ui/selector-mapa';
import { PATRON_CORREO, PATRON_NOMBRE_PERSONA, PATRON_TELEFONO } from '../../../../shared/validators/validacion-campos';

interface DireccionForm {
  direccion: string;
  referencia: string;
  distrito: string;
  esPrincipal: boolean;
  latitud: number | null;
  longitud: number | null;
}

interface ClienteForm {
  id: number | null;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  telefono: string;
  correo: string;
  direcciones: DireccionForm[];
}

/** Directorio de clientes y sus direcciones (R1.1, R1.2). */
@Component({
  selector: 'app-admin-clientes',
  imports: [FormsModule, RouterLink, DatePipe, SolesPipe, EstadoVacio, InsigniaEstado, Modal, SelectorMapa, FiltroCaracteresDirective, Paginacion],
  templateUrl: './admin-clientes.html',
})
export class AdminClientes implements OnInit {
  private readonly api = inject(ClientesService);
  private readonly pedidosApi = inject(PedidosService);
  private readonly toast = inject(ToastService);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly clientes = signal<Cliente[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly texto = signal('');
  protected readonly pagina = signal(0);

  protected readonly seleccionado = signal<Cliente | null>(null);
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly cargandoPedidos = signal(false);

  protected readonly formulario = signal<ClienteForm | null>(null);
  protected readonly guardando = signal(false);

  protected readonly filtrados = computed(() => {
    const t = this.texto().trim().toLowerCase();
    const lista = [...this.clientes()].sort((a, b) => a.persona.nombreCompleto.localeCompare(b.persona.nombreCompleto));
    if (!t) {
      return lista;
    }
    return lista.filter(
      (c) =>
        c.persona.nombreCompleto.toLowerCase().includes(t) ||
        (c.persona.telefono ?? '').includes(t) ||
        (c.persona.correo ?? '').toLowerCase().includes(t),
    );
  });
  protected readonly paginaClientes = computed(() => elementosPagina(this.filtrados(), this.pagina()));

  protected readonly totalComprado = computed(() =>
    this.pedidos()
      .filter((p) => p.estado.nombre !== 'CANCELADO')
      .reduce((s, p) => s + p.total, 0),
  );

  ngOnInit(): void {
    this.cargar();
    if (this.ruta.snapshot.queryParamMap.get('nuevo')) {
      this.nuevo();
    }
  }

  protected cargar(idSeleccionar?: number | null): void {
    this.cargando.set(true);
    this.pagina.set(0);
    this.api.listar().subscribe({
      next: (lista) => {
        this.clientes.set(lista);
        this.cargando.set(false);
        const id = idSeleccionar ?? this.seleccionado()?.idCliente;
        const elegido = lista.find((c) => c.idCliente === id);
        if (elegido) {
          this.ver(elegido);
        }
      },
      error: (e) => {
        this.error.set(mensajeError(e, 'No se pudieron cargar los clientes'));
        this.cargando.set(false);
      },
    });
  }

  protected buscarTexto(texto: string): void {
    this.texto.set(texto);
    this.pagina.set(0);
  }

  protected iniciales(c: Cliente): string {
    return c.persona.nombreCompleto
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }

  protected ver(c: Cliente): void {
    this.seleccionado.set(c);
    this.cargandoPedidos.set(true);
    this.pedidosApi
      .porCliente(c.idCliente)
      .pipe(catchError(() => of([] as Pedido[])))
      .subscribe((p) => {
        this.pedidos.set(p);
        this.cargandoPedidos.set(false);
      });
  }

  protected nuevo(): void {
    this.formulario.set({
      id: null,
      nombres: '',
      apellidoPaterno: '',
      apellidoMaterno: '',
      telefono: '',
      correo: '',
      direcciones: [{ direccion: '', referencia: '', distrito: '', esPrincipal: true, latitud: null, longitud: null }],
    });
  }

  /** El backend solo devuelve el nombre completo: se separa como mejor estimación para editar. */
  protected editar(c: Cliente): void {
    const partes = c.persona.nombreCompleto.split(' ').filter(Boolean);
    const apellidoMaterno = partes.length >= 3 ? partes.pop()! : '';
    const apellidoPaterno = partes.length >= 2 ? partes.pop()! : '';
    this.formulario.set({
      id: c.idCliente,
      nombres: partes.join(' '),
      apellidoPaterno,
      apellidoMaterno,
      telefono: c.persona.telefono ?? '',
      correo: c.persona.correo ?? '',
      direcciones: c.direcciones
        .filter((d) => d.activo)
        .map((d) => ({
          direccion: d.direccion,
          referencia: d.referencia ?? '',
          distrito: d.distrito ?? '',
          esPrincipal: d.esPrincipal,
          latitud: d.latitud,
          longitud: d.longitud,
        })),
    });
  }

  protected agregarDireccion(f: ClienteForm): void {
    f.direcciones.push({ direccion: '', referencia: '', distrito: '', esPrincipal: f.direcciones.length === 0, latitud: null, longitud: null });
  }

  protected actualizarCoordenadas(d: DireccionForm, p: { latitud: number; longitud: number }): void { d.latitud = p.latitud; d.longitud = p.longitud; }

  protected quitarDireccion(f: ClienteForm, i: number): void {
    const eraPrincipal = f.direcciones[i].esPrincipal;
    f.direcciones.splice(i, 1);
    if (eraPrincipal && f.direcciones.length > 0) {
      f.direcciones[0].esPrincipal = true;
    }
  }

  protected marcarPrincipal(f: ClienteForm, i: number): void {
    f.direcciones.forEach((d, j) => (d.esPrincipal = i === j));
  }

  protected guardar(): void {
    const f = this.formulario();
    if (!f) {
      return;
    }
    if (!f.nombres.trim() || !f.apellidoPaterno.trim()) {
      this.toast.info('Nombres y apellido paterno son obligatorios.');
      return;
    }
    if (
      !PATRON_NOMBRE_PERSONA.test(f.nombres.trim()) ||
      !PATRON_NOMBRE_PERSONA.test(f.apellidoPaterno.trim()) ||
      (f.apellidoMaterno.trim() && !PATRON_NOMBRE_PERSONA.test(f.apellidoMaterno.trim()))
    ) {
      this.toast.info('Los nombres y apellidos solo pueden contener letras, espacios, apóstrofes o guiones.');
      return;
    }
    if (!PATRON_TELEFONO.test(f.telefono.trim())) {
      this.toast.info('Ingresa 9 dígitos o +51 seguido de 9 dígitos.');
      return;
    }
    if (f.correo.trim() && !PATRON_CORREO.test(f.correo.trim())) {
      this.toast.info('Ingresa un correo válido.');
      return;
    }
    const direcciones = f.direcciones.filter((d) => d.direccion.trim());
    if (direcciones.length === 0) {
      this.toast.info('Registra al menos una dirección.');
      return;
    }
    const dto: ClienteRequest = {
      persona: {
        nombres: f.nombres.trim(),
        apellidoPaterno: f.apellidoPaterno.trim(),
        apellidoMaterno: f.apellidoMaterno.trim() || null,
        telefono: f.telefono.trim(),
        correo: f.correo.trim() || null,
      },
      direcciones: direcciones.map((d) => ({
        direccion: d.direccion.trim(),
        referencia: d.referencia.trim() || null,
        distrito: d.distrito,
        latitud: d.latitud,
        longitud: d.longitud,
        esPrincipal: d.esPrincipal,
      })),
    };
    this.guardando.set(true);
    if (f.id) {
      this.api.actualizar(f.id, dto).subscribe({
        next: (c) => this.guardado(c.idCliente, 'Cliente actualizado.'),
        error: (e) => this.falloGuardar(e),
      });
    } else {
      this.api.crear(dto).subscribe({
        next: (id) => this.guardado(id, 'Cliente registrado.'),
        error: (e) => this.falloGuardar(e),
      });
    }
  }

  private guardado(id: number | null, mensaje: string): void {
    this.guardando.set(false);
    this.formulario.set(null);
    this.toast.exito(mensaje);
    this.cargar(id);
  }

  private falloGuardar(e: unknown): void {
    this.guardando.set(false);
    this.toast.error(e, 'No se pudo guardar el cliente');
  }
}

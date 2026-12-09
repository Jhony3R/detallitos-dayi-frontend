import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { mensajeError } from '../../../core/api/api-error';
import { FiltroCaracteresDirective } from '../../../shared/ui/filtro-caracteres.directive';
import { PATRON_CORREO, PATRON_NOMBRE_PERSONA, PATRON_TELEFONO } from '../../../shared/validators/validacion-campos';
import { LegalService, ConsultaDniResponse, Reclamo, ReclamoRequest, TipoReclamo } from '../data/legal.service';

interface DatosFormularioReclamo {
  tipo: TipoReclamo;
  nombres: string;
  apellidos: string;
  tipoDocumento: string;
  numeroDocumento: string;
  domicilio: string;
  correo: string;
  detalle: string;
  pedidoConsumidor: string;
  menorEdad: boolean;
  telefono: string;
  bienServicio: string;
  montoReclamado: number | null;
  idPedido?: number | null;
}

export function crearReclamoRequest(datos: DatosFormularioReclamo): ReclamoRequest {
  const dto: ReclamoRequest = {
    tipo: datos.tipo,
    nombres: datos.nombres.trim(),
    apellidos: datos.apellidos.trim(),
    tipoDocumento: datos.tipoDocumento.trim(),
    numeroDocumento: datos.numeroDocumento.trim(),
    domicilio: datos.domicilio.trim(),
    correo: datos.correo.trim(),
    detalle: datos.detalle.trim(),
    pedidoConsumidor: datos.pedidoConsumidor.trim(),
    menorEdad: datos.menorEdad,
  };
  if (datos.telefono.trim()) {
    dto.telefono = datos.telefono.trim();
  }
  if (datos.bienServicio.trim()) {
    dto.bienServicio = datos.bienServicio.trim();
  }
  if (datos.montoReclamado !== null) {
    dto.montoReclamado = datos.montoReclamado;
  }
  if (datos.idPedido !== null && datos.idPedido !== undefined) {
    dto.idPedido = datos.idPedido;
  }
  return dto;
}

@Component({
  selector: 'app-reclamos',
  imports: [FormsModule, FiltroCaracteresDirective],
  template: `
    <main class="mx-auto max-w-3xl px-4 py-10">
      <h1 class="text-4xl font-semibold">Libro de reclamaciones</h1>
      <div class="mt-6 grid gap-6 md:grid-cols-2">
        <form class="tarjeta space-y-3 p-6" (ngSubmit)="enviar()">
          <h2 class="text-xl font-semibold">Registrar reclamo o queja</h2>
          <select class="campo" [(ngModel)]="tipo" name="tipo">
            <option value="RECLAMO">Reclamo</option>
            <option value="QUEJA">Queja</option>
          </select>
          <div class="grid gap-3 sm:grid-cols-2">
            <input class="campo" filtroCaracteres="nombre" name="nombres" [(ngModel)]="nombres" maxlength="120" placeholder="Nombres" autocomplete="given-name" required>
            <input class="campo" filtroCaracteres="nombre" name="apellidos" [(ngModel)]="apellidos" maxlength="120" placeholder="Apellidos" autocomplete="family-name" required>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <input class="campo" filtroCaracteres="nombre" name="tipoDocumento" [(ngModel)]="tipoDocumento" maxlength="12" placeholder="Tipo de documento (DNI)" required>
            <div class="flex gap-2">
              <input class="campo min-w-0 flex-1" filtroCaracteres="documento" name="numeroDocumento" [ngModel]="numeroDocumento" (ngModelChange)="cambioNumeroDocumento($event)" [disabled]="consultandoDni()" maxlength="20" placeholder="Número de documento" required>
              @if (tipoDocumento.toUpperCase() === 'DNI') {
                <button type="button" class="btn-secundario shrink-0" [disabled]="consultandoDni() || !dniConsultable()" (click)="consultarDni()">
                  @if (consultandoDni()) { Consultando… } @else { Consultar DNI }
                </button>
              }
            </div>
            @if (errorDni()) { <p class="text-xs text-peligro" role="alert">{{ errorDni() }}</p> }
            @if (fuenteDni()) { <p class="text-xs text-exito">Datos completados desde {{ fuenteDni() === 'BASE_DATOS' ? 'un reclamo anterior' : 'Factiliza' }}. Puedes corregirlos antes de enviar.</p> }
          </div>
          <input class="campo" name="domicilio" [(ngModel)]="domicilio" maxlength="160" placeholder="Domicilio" autocomplete="street-address" required>
          <input class="campo" type="tel" filtroCaracteres="telefono" name="telefono" [(ngModel)]="telefono" maxlength="15" inputmode="tel" placeholder="Teléfono (opcional)" autocomplete="tel">
          <input class="campo" type="email" name="correo" [(ngModel)]="correo" maxlength="120" placeholder="Correo electrónico" autocomplete="email" required>
          <label class="flex items-center gap-2 text-sm">
            <input type="checkbox" name="menorEdad" [(ngModel)]="menorEdad">
            Soy menor de edad
          </label>
          <textarea class="campo min-h-20" name="bienServicio" [(ngModel)]="bienServicio" maxlength="30" placeholder="Bien o servicio relacionado (opcional)"></textarea>
          <input class="campo" type="number" min="0" step="0.01" name="montoReclamado" [(ngModel)]="montoReclamado" placeholder="Monto reclamado en soles (opcional)">
          <input class="campo" type="number" name="idPedido" [(ngModel)]="idPedido" min="1" step="1" placeholder="Número de pedido (opcional)">
          <textarea class="campo min-h-24" name="detalle" [(ngModel)]="detalle" maxlength="2000" placeholder="Describe lo ocurrido" required></textarea>
          <textarea class="campo min-h-20" name="pedidoConsumidor" [(ngModel)]="pedidoConsumidor" maxlength="2000" placeholder="¿Qué solución solicitas?" required></textarea>
          @if (error()) {
            <p class="text-sm text-peligro" role="alert">{{ error() }}</p>
          }
          <button class="btn-primario w-full" [disabled]="enviando() || consultandoDni()">Registrar</button>
          @if (codigo()) {
            <p class="rounded-lg bg-exito-suave p-3 text-sm">Código de seguimiento: <strong>{{ codigo() }}</strong></p>
          }
        </form>

        <section class="tarjeta h-fit space-y-3 p-6">
          <h2 class="text-xl font-semibold">Consultar estado</h2>
          <input class="campo" [(ngModel)]="codigoConsulta" placeholder="Código de seguimiento">
          <button class="btn-secundario w-full" (click)="consultar()">Consultar</button>
          @if (estado(); as reclamo) {
            <div class="rounded-lg bg-superficie-baja p-3 text-sm">
              <p><b>Estado:</b> {{ reclamo.estado }}</p>
              @if (reclamo.respuesta) {
                <p class="mt-2"><b>Respuesta:</b> {{ reclamo.respuesta }}</p>
              }
            </div>
          }
          @if (errorConsulta()) {
            <p class="text-sm text-peligro" role="alert">{{ errorConsulta() }}</p>
          }
        </section>
      </div>
    </main>
  `,
})
export class ReclamosPage {
  private readonly api = inject(LegalService);

  protected tipo: TipoReclamo = 'RECLAMO';
  protected nombres = '';
  protected apellidos = '';
  protected tipoDocumento = 'DNI';
  protected numeroDocumento = '';
  protected domicilio = '';
  protected telefono = '';
  protected correo = '';
  protected menorEdad = false;
  protected bienServicio = '';
  protected montoReclamado: number | null = null;
  protected idPedido: number | null = null;
  protected detalle = '';
  protected pedidoConsumidor = '';
  protected codigoConsulta = '';
  protected readonly codigo = signal('');
  protected readonly estado = signal<Reclamo | null>(null);
  protected readonly error = signal('');
  protected readonly errorConsulta = signal('');
  protected readonly enviando = signal(false);
  protected readonly consultandoDni = signal(false);
  protected readonly fuenteDni = signal<ConsultaDniResponse['fuente'] | null>(null);
  protected readonly errorDni = signal('');

  protected dniConsultable(): boolean {
    return /^[0-9]{8}$/.test(this.numeroDocumento.trim());
  }

  protected cambioNumeroDocumento(valor: string): void {
    if (valor !== this.numeroDocumento) {
      if (this.fuenteDni()) {
        this.nombres = '';
        this.apellidos = '';
      }
      this.numeroDocumento = valor;
      this.fuenteDni.set(null);
      this.errorDni.set('');
    }
  }

  protected consultarDni(): void {
    const dni = this.numeroDocumento.trim();
    if (!/^[0-9]{8}$/.test(dni)) {
      this.errorDni.set('Ingresa un DNI de exactamente 8 dígitos.');
      return;
    }
    this.errorDni.set('');
    this.consultandoDni.set(true);
    this.api.consultarDni(dni).subscribe({
      next: (datos) => {
        this.numeroDocumento = datos.numeroDocumento;
        this.nombres = datos.nombres;
        this.apellidos = datos.apellidos;
        this.fuenteDni.set(datos.fuente);
        this.consultandoDni.set(false);
      },
      error: (e: unknown) => {
        this.errorDni.set(mensajeError(e, 'No se pudieron consultar los datos del DNI. Puedes completar nombres y apellidos manualmente.'));
        this.consultandoDni.set(false);
      },
    });
  }

  protected enviar(): void {
    if (this.montoReclamado !== null && (!Number.isFinite(this.montoReclamado) || this.montoReclamado < 0)) {
      this.error.set('El monto reclamado debe ser un número igual o mayor que cero.');
      return;
    }

    const dto = crearReclamoRequest({
      tipo: this.tipo,
      nombres: this.nombres,
      apellidos: this.apellidos,
      tipoDocumento: this.tipoDocumento,
      numeroDocumento: this.numeroDocumento,
      domicilio: this.domicilio,
      correo: this.correo,
      detalle: this.detalle,
      pedidoConsumidor: this.pedidoConsumidor,
      menorEdad: this.menorEdad,
      telefono: this.telefono,
      bienServicio: this.bienServicio,
      montoReclamado: this.montoReclamado,
      idPedido: this.idPedido,
    });
    const camposObligatorios = [
      dto.nombres,
      dto.apellidos,
      dto.tipoDocumento,
      dto.numeroDocumento,
      dto.domicilio,
      dto.correo,
      dto.detalle,
      dto.pedidoConsumidor,
    ];
    if (camposObligatorios.some((valor) => !valor)) {
      this.error.set('Completa todos los campos obligatorios.');
      return;
    }
    if (
      !PATRON_NOMBRE_PERSONA.test(dto.nombres) ||
      !PATRON_NOMBRE_PERSONA.test(dto.apellidos) ||
      !PATRON_NOMBRE_PERSONA.test(dto.tipoDocumento)
    ) {
      this.error.set('Revisa nombres, apellidos y tipo de documento; contienen caracteres no permitidos.');
      return;
    }
    if (
      (dto.tipoDocumento.toUpperCase() === 'DNI' && !/^[0-9]{8}$/.test(dto.numeroDocumento)) ||
      (dto.tipoDocumento.toUpperCase() !== 'DNI' && !/^[A-Z0-9-]{5,20}$/.test(dto.numeroDocumento))
    ) {
      this.error.set('Ingresa un número de documento válido.');
      return;
    }
    if (!PATRON_CORREO.test(dto.correo)) {
      this.error.set('Ingresa un correo válido.');
      return;
    }
    if (dto.telefono && !PATRON_TELEFONO.test(dto.telefono)) {
      this.error.set('Ingresa 9 dígitos o +51 seguido de 9 dígitos.');
      return;
    }
    if (dto.idPedido !== undefined && dto.idPedido !== null && (!Number.isInteger(dto.idPedido) || dto.idPedido < 1)) {
      this.error.set('El número de pedido debe ser un entero positivo.');
      return;
    }

    this.error.set('');
    this.errorConsulta.set('');
    this.enviando.set(true);
    this.api.registrarReclamo(dto).subscribe({
      next: (reclamo) => {
        this.codigo.set(reclamo.codigoSeguimiento);
        this.enviando.set(false);
      },
      error: (e: unknown) => {
        this.error.set(mensajeError(e, 'No se pudo registrar el reclamo. Revisa los datos e intenta nuevamente.'));
        this.enviando.set(false);
      },
    });
  }

  protected consultar(): void {
    this.errorConsulta.set('');
    this.api.estadoReclamo(this.codigoConsulta.trim()).subscribe({
      next: (reclamo) => this.estado.set(reclamo),
      error: () => {
        this.estado.set(null);
        this.errorConsulta.set('No encontramos ese código de seguimiento.');
      },
    });
  }
}

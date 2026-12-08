import { Component, computed, input } from '@angular/core';

interface Estilo {
  texto: string;
  icono: string;
  clases: string;
}

// Estados de tbl_estado_pedido y tbl_estado_entrega (data.sql del backend).
const ESTILOS: Record<string, Estilo> = {
  PENDIENTE: { texto: 'Pendiente', icono: 'hourglass_top', clases: 'bg-aviso-suave text-aviso' },
  EN_PREPARACION: { texto: 'En preparación', icono: 'local_florist', clases: 'bg-crema text-primario-oscuro' },
  LISTO: { texto: 'Listo', icono: 'inventory_2', clases: 'bg-azul-suave text-azul' },
  ENTREGADO: { texto: 'Entregado', icono: 'check_circle', clases: 'bg-exito-suave text-exito' },
  CANCELADO: { texto: 'Cancelado', icono: 'block', clases: 'bg-peligro-suave text-peligro' },
  PROGRAMADA: { texto: 'Programada', icono: 'event', clases: 'bg-aviso-suave text-aviso' },
  REPROGRAMADA: { texto: 'Reprogramada', icono: 'event_repeat', clases: 'bg-crema text-primario-oscuro' },
  EN_RUTA: { texto: 'En ruta', icono: 'local_shipping', clases: 'bg-azul-suave text-azul' },
  ENTREGADA: { texto: 'Entregada', icono: 'check_circle', clases: 'bg-exito-suave text-exito' },
  CANCELADA: { texto: 'Cancelada', icono: 'block', clases: 'bg-peligro-suave text-peligro' },
  PUNTO_PENDIENTE_CONFIRMACION: { texto: 'Punto por confirmar', icono: 'location_searching', clases: 'bg-aviso-suave text-aviso' },
  COTIZACION_PENDIENTE: { texto: 'Cotización pendiente', icono: 'request_quote', clases: 'bg-aviso-suave text-aviso' },
  COTIZACION_ENVIADA: { texto: 'Cotización enviada', icono: 'send', clases: 'bg-azul-suave text-azul' },
  ATENDIDA: { texto: 'Atendida', icono: 'task_alt', clases: 'bg-exito-suave text-exito' },
  ENVIADA: { texto: 'Enviada', icono: 'send', clases: 'bg-exito-suave text-exito' },
  FALLIDA: { texto: 'Fallida', icono: 'error', clases: 'bg-peligro-suave text-peligro' },
  ACTIVO: { texto: 'Activo', icono: 'check', clases: 'bg-exito-suave text-exito' },
  INACTIVO: { texto: 'Inactivo', icono: 'pause', clases: 'bg-superficie-baja text-tenue' },
};

/** Insignia de color para cualquier estado del sistema. */
@Component({
  selector: 'app-insignia-estado',
  template: `
    <span class="insignia {{ estilo().clases }}">
      <span class="material-symbols-outlined text-sm!">{{ estilo().icono }}</span>
      {{ estilo().texto }}
    </span>
  `,
})
export class InsigniaEstado {
  readonly estado = input.required<string | null | undefined>();

  protected readonly estilo = computed<Estilo>(() => {
    const clave = (this.estado() ?? '').toUpperCase();
    return (
      ESTILOS[clave] ?? {
        texto: this.estado() ?? '—',
        icono: 'radio_button_unchecked',
        clases: 'bg-superficie-baja text-tinta-suave',
      }
    );
  });
}

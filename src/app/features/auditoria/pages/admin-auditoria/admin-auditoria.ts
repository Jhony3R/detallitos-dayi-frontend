import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { mensajeError } from '../../../../core/api/api-error';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { AuditoriaService } from '../../data/auditoria.service';
import { EventoSeguridad, PaginaApi, RegistroAuditoria } from '../../data/auditoria.models';

type PestanaAuditoria = 'operaciones' | 'seguridad';

@Component({
  selector: 'app-admin-auditoria',
  imports: [FormsModule, EstadoVacio],
  templateUrl: './admin-auditoria.html',
})
export class AdminAuditoria implements OnInit {
  private readonly api = inject(AuditoriaService);
  protected readonly pestana = signal<PestanaAuditoria>('operaciones');
  protected readonly registros = signal<RegistroAuditoria[]>([]);
  protected readonly eventos = signal<EventoSeguridad[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly pagina = signal(0);
  protected readonly total = signal<number | null>(null);
  protected readonly limite = 50;

  protected idUsuario = '';
  protected recurso = '';
  protected desde = '';
  protected hasta = '';

  ngOnInit(): void { this.cargar(); }

  protected cambiarPestana(pestana: PestanaAuditoria): void {
    if (this.pestana() === pestana) return;
    this.pestana.set(pestana);
    this.pagina.set(0);
    this.cargar();
  }

  protected filtrar(): void {
    this.pagina.set(0);
    this.cargar();
  }

  protected limpiar(): void {
    this.idUsuario = '';
    this.recurso = '';
    this.desde = '';
    this.hasta = '';
    this.filtrar();
  }

  protected moverPagina(delta: number): void {
    const nueva = this.pagina() + delta;
    if (nueva < 0 || (this.total() != null && nueva * this.limite >= this.total()!)) return;
    this.pagina.set(nueva);
    this.cargar();
  }

  protected haySiguiente(): boolean {
    if (this.total() != null) return (this.pagina() + 1) * this.limite < this.total()!;
    return this.pestana() === 'operaciones' ? this.registros().length === this.limite : this.eventos().length === this.limite;
  }

  protected usuario(r: RegistroAuditoria): string {
    if (typeof r.usuario === 'string') return r.usuario;
    const id = r.idUsuario ?? r.id_usuario;
    return r.username ?? r.usuario?.username ?? r.usuario?.nombre ?? (id != null ? `Usuario #${id}` : 'Sistema');
  }

  protected usuarioIntentado(e: EventoSeguridad): string {
    if (typeof e.usuario === 'string' && e.usuario.trim()) return e.usuario;
    const id = e.idUsuario ?? e.id_usuario;
    const usuario = typeof e.usuario === 'string'
      ? e.usuario.trim()
      : e.usuario?.username?.trim() || e.usuario?.nombre?.trim();
    return e.usuarioIntentado?.trim() || e.identidadIntentada?.trim() || e.username?.trim() ||
      e.identificador?.trim() || usuario || (id != null ? `Usuario #${id}` : 'No identificado por la API');
  }

  protected fecha(r: RegistroAuditoria | EventoSeguridad): string {
    const fecha = r.fecha ?? r.fechaCreacion ?? r.fechaEvento ?? r.fecha_evento;
    if (!fecha) return '—';

    // Renderiza DATETIME de MySQL y timestamps ISO directamente, sin depender
    // de que DatePipe o el navegador reconozcan microsegundos o zona horaria.
    const partes = fecha.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})/);
    return partes ? `${partes[3]}/${partes[2]}/${partes[1]} ${partes[4]}:${partes[5]}:${partes[6]}` : fecha;
  }

  protected userAgent(r: RegistroAuditoria | EventoSeguridad): string | null {
    return r.navegador ?? r.userAgent ?? r.user_agent ?? null;
  }

  protected estadoHttp(e: EventoSeguridad): number | null {
    return e.codigoHttp ?? e.estadoHttp ?? e.estado_http ?? null;
  }

  private cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    if (this.pestana() === 'operaciones') {
      this.api.auditoria({
          idUsuario: this.idUsuario.trim() ? Number(this.idUsuario) : null,
          recurso: this.recurso,
          desde: this.desde,
          hasta: this.hasta,
          pagina: this.pagina(),
          limite: this.limite,
        })
        .subscribe({
          next: (resultado: PaginaApi<RegistroAuditoria>) => this.cargarOperaciones(resultado),
          error: (e: unknown) => this.falloCarga(e),
        });
    } else {
      this.api.eventosSeguridad(this.pagina(), this.limite).subscribe({
        next: (resultado: PaginaApi<EventoSeguridad>) => this.cargarEventos(resultado),
        error: (e: unknown) => this.falloCarga(e),
      });
    }
  }

  private cargarOperaciones(resultado: PaginaApi<RegistroAuditoria>): void {
    this.registros.set(resultado.contenido);
    this.total.set(resultado.totalElementos);
    this.cargando.set(false);
  }

  private cargarEventos(resultado: PaginaApi<EventoSeguridad>): void {
    this.eventos.set(resultado.contenido);
    this.total.set(resultado.totalElementos);
    this.cargando.set(false);
  }

  private falloCarga(error: unknown): void {
    this.error.set(mensajeError(error, 'No se pudo cargar la auditoría'));
    this.cargando.set(false);
  }
}

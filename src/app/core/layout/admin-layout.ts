import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { InventarioService } from '../../features/inventario/data/inventario.service';
import { ToastService } from '../ui/toast.service';

interface EnlaceMenu {
  ruta: string;
  texto: string;
  icono: string;
}

/** Marco de la consola de administración: barra lateral, barra superior y contenido. */
@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './admin-layout.html',
})
export class AdminLayout implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly inventario = inject(InventarioService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly menuMovil = signal(false);
  protected readonly alertas = signal(0);
  protected readonly rutaActual = signal(this.router.url);

  protected readonly enlaces: EnlaceMenu[] = [
    { ruta: '/admin/pedidos', texto: 'Pedidos', icono: 'receipt_long' },
    { ruta: '/admin/pedidos/cancelaciones', texto: 'Cancelaciones', icono: 'assignment_return' },
    { ruta: '/admin/inventario', texto: 'Inventario y stock', icono: 'inventory_2' },
    { ruta: '/admin/delivery', texto: 'Delivery', icono: 'local_shipping' },
    { ruta: '/admin/repartidores', texto: 'Repartidores', icono: 'two_wheeler' },
    { ruta: '/admin/clientes', texto: 'Clientes', icono: 'group' },
    { ruta: '/admin/legal', texto: 'Términos y reclamos', icono: 'policy' },
    { ruta: '/admin/auditoria', texto: 'Auditoría', icono: 'manage_search' },
    { ruta: '/admin/catalogo', texto: 'Catálogo y recetas', icono: 'menu_book' },
    { ruta: '/admin/ajustes', texto: 'Ajustes', icono: 'settings' },
  ];

  ngOnInit(): void {
    this.cargarAlertas();
    // Se refresca el contador de alertas al cambiar de pantalla (los movimientos pueden generarlas)
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
      this.menuMovil.set(false);
      this.rutaActual.set(this.router.url);
      this.cargarAlertas();
    });
  }

  protected enlaceActivo(ruta: string): boolean {
    const actual = this.rutaActual().split(/[?#]/, 1)[0];
    if (ruta === '/admin/pedidos') {
      return actual === ruta || (actual.startsWith(`${ruta}/`) && !actual.startsWith(`${ruta}/cancelaciones`));
    }
    return actual === ruta || actual.startsWith(`${ruta}/`);
  }

  private cargarAlertas(): void {
    this.inventario.resumen().subscribe({
      next: (r) => this.alertas.set(r.alertasPendientes),
      error: () => this.alertas.set(0),
    });
  }

  protected salir(): void {
    this.toast.info('Sesión cerrada.');
    this.auth.cerrarSesion();
  }
}

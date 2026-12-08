import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { CarritoService } from '../../features/pedidos/data/carrito.service';
import { ToastService } from '../ui/toast.service';

const WHATSAPP_DUENA = '51930995166';
const MENSAJE_WHATSAPP = 'Hola, quisiera hacer una consulta.';

/** Marco de la tienda: cabecera con navegación y carrito, y pie de página. */
@Component({
  selector: 'app-tienda-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './tienda-layout.html',
})
export class TiendaLayout {
  protected readonly auth = inject(AuthService);
  protected readonly carrito = inject(CarritoService);
  private readonly toast = inject(ToastService);
  protected readonly menuAbierto = signal(false);
  protected readonly anio = new Date().getFullYear();
  protected readonly enlaceWhatsapp = `https://wa.me/${WHATSAPP_DUENA}?text=${encodeURIComponent(MENSAJE_WHATSAPP)}`;

  protected salir(): void {
    this.menuAbierto.set(false);
    this.toast.info('Sesión cerrada.');
    this.auth.cerrarSesion();
  }
}

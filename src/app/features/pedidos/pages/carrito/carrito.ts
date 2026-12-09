import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../core/ui/toast.service';
import { SolesPipe } from '../../../../shared/pipes/soles.pipe';
import { ApiAssetDirective } from '../../../../shared/ui/api-asset.directive';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { CarritoService, ItemCarrito, subtotalItem } from '../../data/carrito.service';

/** Carrito (pantalla que no estaba en los bocetos). */
@Component({
  selector: 'app-carrito',
  imports: [RouterLink, SolesPipe, EstadoVacio, FormsModule, ApiAssetDirective],
  templateUrl: './carrito.html',
})
export class Carrito {
  protected readonly carrito = inject(CarritoService);
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly subtotal = subtotalItem;
  protected esRamoRosas(nombre: string): boolean { return /ramo.*rosa|rosa.*ramo/i.test(nombre); }
  protected cambiarRosas(uid: string, valor: number): void { this.carrito.cambiarNumeroRosas(uid, valor); }
  protected totalItem(item: ItemCarrito): number { return (this.esRamoRosas(item.nombre) ? 5 * (item.numeroRosas ?? 1) : item.precioUnitario) * item.cantidad + item.complementos.reduce((s, c) => s + c.precio * item.cantidad, 0); }

  protected quitar(uid: string): void {
    this.carrito.quitar(uid);
    this.toast.info('Producto retirado del carrito.');
  }

  /** La imagen se perdió al recargar la página (los archivos no se guardan en el navegador). */
  protected imagenPerdida(item: ItemCarrito): boolean {
    return !!item.nombreImagenReferencia && !this.carrito.archivoDe(item.uid);
  }

  protected adjuntar(item: ItemCarrito, evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0] ?? null;
    entrada.value = '';
    if (!archivo) {
      return;
    }
    if (!['image/jpeg', 'image/png'].includes(archivo.type) || archivo.size > 5 * 1024 * 1024) {
      this.toast.error('La imagen debe ser JPG o PNG y pesar como máximo 5 MB.');
      return;
    }
    this.carrito.adjuntar(item.uid, archivo);
    this.toast.exito('Imagen de referencia adjuntada.');
  }
}

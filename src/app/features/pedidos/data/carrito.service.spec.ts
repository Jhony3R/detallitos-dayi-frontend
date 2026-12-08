import { TestBed } from '@angular/core/testing';
import { CarritoService, ItemCarrito } from './carrito.service';

describe('CarritoService stock limits', () => {
  let carrito: CarritoService;

  beforeEach(() => {
    localStorage.removeItem('dd.carrito');
    TestBed.configureTestingModule({ providers: [CarritoService] });
    carrito = TestBed.inject(CarritoService);
  });

  function item(cantidad: number, cantidadMaximaPedido: number): Omit<ItemCarrito, 'uid'> {
    return {
      idProducto: 1,
      nombre: 'Producto de prueba',
      imagen: null,
      precioUnitario: 10,
      cantidad,
      cantidadMaximaPedido,
      numeroRosas: null,
      idColor: null,
      nombreColor: null,
      codigoHexColor: null,
      complementos: [],
      especificaciones: null,
      nombreImagenReferencia: null,
    };
  }

  it('rechaza agregar una cantidad que excede el stock total del producto', () => {
    expect(carrito.agregar(item(2, 3), null)).toBe(true);
    expect(carrito.agregar(item(2, 3), null)).toBe(false);
    expect(carrito.items().reduce((total, actual) => total + actual.cantidad, 0)).toBe(2);
  });

  it('detecta exceso si el stock disminuye y permite corregir la cantidad', () => {
    carrito.agregar(item(2, 5), null);
    const uid = carrito.items()[0].uid;

    carrito.actualizarLimitesStock([{ idProducto: 1, cantidadMaximaPedido: 1 }]);
    expect(carrito.productosConExcesoStock()).toEqual(['Producto de prueba']);

    carrito.cambiarCantidad(uid, 1);
    expect(carrito.productosConExcesoStock()).toEqual([]);
  });
});

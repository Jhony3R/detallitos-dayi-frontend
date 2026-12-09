import { crearReclamoRequest } from './reclamos';

describe('crearReclamoRequest', () => {
  it('mapea los campos obligatorios y opcionales con los nombres del DTO público', () => {
    expect(
      crearReclamoRequest({
        tipo: 'RECLAMO',
        nombres: ' Nombre de prueba ',
        apellidos: ' Apellido de prueba ',
        tipoDocumento: 'DNI',
        numeroDocumento: '12345678',
        domicilio: 'Dirección de prueba',
        correo: 'prueba@example.com',
        detalle: 'Descripción de prueba',
        pedidoConsumidor: 'Solicito una solución',
        menorEdad: false,
        telefono: '999111222',
        bienServicio: 'Producto de prueba',
        montoReclamado: 8.5,
      }),
    ).toEqual({
      tipo: 'RECLAMO',
      nombres: 'Nombre de prueba',
      apellidos: 'Apellido de prueba',
      tipoDocumento: 'DNI',
      numeroDocumento: '12345678',
      domicilio: 'Dirección de prueba',
      correo: 'prueba@example.com',
      detalle: 'Descripción de prueba',
      pedidoConsumidor: 'Solicito una solución',
      menorEdad: false,
      telefono: '999111222',
      bienServicio: 'Producto de prueba',
      montoReclamado: 8.5,
    });
  });
});

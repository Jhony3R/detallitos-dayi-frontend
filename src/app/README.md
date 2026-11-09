# Estructura de la aplicación

La aplicación se organiza por funcionalidades del negocio descritas en el diccionario de datos:

- `features/seguridad`: acceso y usuarios internos.
- `features/clientes`: clientes y sus direcciones.
- `features/catalogo-productos`: productos, categorías, colores e imágenes.
- `features/pedidos`: pedidos, detalle y personalizaciones.
- `features/pagos`: pagos y medios de pago.
- `features/inventario`: insumos, movimientos y alertas de stock.
- `features/entregas`: entregas, estados y repartidores.

Cada funcionalidad puede contener sus páginas, componentes propios, acceso a datos, modelos y archivo de rutas. Las rutas se dejan vacías hasta que existan pantallas que registrar.

- `core`: infraestructura de uso global o de instancia única, como autenticación, guards, interceptores y layout.
- `shared`: componentes, directivas y pipes reutilizables que no pertenecen a una funcionalidad.

Los modelos del frontend deben representar los datos que la interfaz consume o envía a la API; no tienen que replicar todas las tablas de la base de datos.

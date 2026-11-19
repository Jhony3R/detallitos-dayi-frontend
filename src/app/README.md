# Estructura de la aplicación

La aplicación se organiza por funcionalidades del negocio descritas en el diccionario de datos:

- `features/seguridad`: acceso (login y registro de clientes) y ajustes.
- `features/clientes`: clientes y sus direcciones.
- `features/catalogo-productos`: catálogo público, personalización, productos, categorías, colores, complementos y recetas.
- `features/pedidos`: carrito, checkout, seguimiento del cliente y gestión de pedidos.
- `features/pagos`: pagos y medios de pago (se usan desde pedidos y ajustes).
- `features/inventario`: insumos, movimientos (kardex) y alertas de stock.
- `features/entregas`: entregas, estados, repartidores y notificaciones.

Cada funcionalidad contiene:

- `data/`: modelos (`*.models.ts`) y servicios HTTP (`*.service.ts`).
- `pages/`: pantallas registradas en el archivo `*.routes.ts` de la funcionalidad.
- `components/`: piezas propias reutilizadas entre pantallas.

Además:

- `core`: infraestructura global: autenticación (servicio, interceptor JWT, guards), layouts de tienda y de administración, avisos (toasts) y utilidades de fecha.
- `shared`: modelos comunes, el pipe `soles`, el modal, las insignias de estado, los estados vacíos y la exportación a CSV.

Los modelos del frontend representan los datos que la interfaz consume o envía a la API; no replican todas las tablas de la base de datos.

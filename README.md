# Detallitos Dayi — Frontend

Aplicación web en **Angular 22** (componentes standalone, signals, sin zone.js) con **Tailwind CSS 4**.
Consume el backend Spring Boot de Detallitos Dayi.

## Cómo ejecutarlo

1. Levanta el backend en `http://localhost:8080`.
2. En esta carpeta:

```bash
npm install
npm start          # ng serve con proxy a http://localhost:8080
```

3. Abre `http://localhost:4200`.

`proxy.conf.json` redirige `/api` y `/uploads` al backend, así que en desarrollo no hace falta configurar CORS.
Si el backend corre en otro puerto, cambia `target` en ese archivo.

Usuario de prueba (de `data.sql`): `admin`, con la contraseña que tenga el hash cargado.

## Pantallas

### Tienda (cliente)
| Ruta | Pantalla | Boceto |
|---|---|---|
| `/acceso` | Iniciar sesión / crear cuenta | Acceso al sistema |
| `/catalogo` | Catálogo con filtros (categoría, precio, texto, orden, disponibles) | Catálogo de curaduría |
| `/catalogo/:id` | Personalización paso 1 (color, complementos) y paso 2 (dedicatoria, imagen) | Personalización 1 y 2 |
| `/carrito` | Carrito | *nueva* |
| `/checkout` | Paso 1 datos y entrega · paso 2 pago del adelanto 50 % | Checkout 1 y 2 |
| `/mis-pedidos/:id` | Historial y seguimiento con línea de tiempo | Mis pedidos |

### Consola de administración (rol ADMIN)
| Ruta | Pantalla | Boceto |
|---|---|---|
| `/admin/pedidos` | Dashboard y gestión de pedidos, exportar CSV | Dashboard y gestión de pedidos |
| `/admin/pedidos/nuevo` | Registrar pedido (WhatsApp / tienda) | *nueva* |
| `/admin/pedidos/:id` | Detalle: ficha de elaboración, historial, pagos, entrega, kardex | *nueva* |
| `/admin/inventario` | Insumos, kardex y alertas de stock | Control de inventario |
| `/admin/catalogo` | Productos (ficha, imágenes, receta, disponibilidad), categorías, colores, complementos | Catálogo y recetas |
| `/admin/clientes` | Directorio de clientes y direcciones | Directorio de clientes |
| `/admin/delivery` | Programación y seguimiento de entregas | Gestión de delivery |
| `/admin/repartidores` | Repartidores | *nueva* |
| `/admin/ajustes` | Contraseña, unidades de medida, medios de pago | *nueva* |

Lo que los bocetos mostraban y el backend no tiene (costo de envío, DNI, SKU, GPS, boletas, etc.)
no se implementó, para no pedir datos que no existen.

## Estado frente al backend

- La **consola de administración** usa los endpoints que ya existen.
- El **registro, el checkout y "Mis pedidos"** necesitan endpoints para el rol CLIENTE que el backend
  aún no tiene. El contrato está en [`BACKEND_PENDIENTE.md`](./BACKEND_PENDIENTE.md).

## Estructura

```
src/app/
  core/        auth (servicio, interceptor JWT, guards), layouts, avisos, utilidades
  shared/      modelos comunes, pipe `soles`, modal, insignias de estado, estados vacíos, CSV
  features/
    seguridad/           acceso y ajustes
    catalogo-productos/  catálogo público, personalización, admin de catálogo y recetas
    pedidos/             carrito, checkout, mis pedidos, admin de pedidos
    pagos/               servicio y modelos de pagos y medios de pago
    inventario/          insumos, kardex, alertas
    clientes/            clientes y direcciones
    entregas/            delivery, repartidores, panel de entrega
```

Cada funcionalidad tiene `data/` (modelos y servicio HTTP), `pages/` (pantallas con ruta) y, si hace falta,
`components/` (piezas reutilizables). Los colores y tipografías del sistema de diseño de los bocetos están en
`src/styles.css` (`@theme`).

## Comandos

```bash
npm run build      # compilación de producción en dist/
npm test           # pruebas con Vitest
```

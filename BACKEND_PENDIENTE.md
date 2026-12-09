# Lo que el frontend necesita del backend

La consola de administración (`/admin/**`) usa solo endpoints que **ya existen** en el backend.
El lado del cliente (registro, checkout y "Mis pedidos") necesita lo que se describe abajo, porque hoy
`SecurityConfig` exige el rol ADMIN para todo excepto `/api/auth/login` y `GET /api/catalogo/**`.

Todo el acceso del cliente está concentrado en dos archivos del frontend; si el grupo decide otras rutas,
solo hay que cambiarlos:

- `src/app/core/auth/auth.service.ts` → `registrarCliente()`
- `src/app/features/pedidos/data/cuenta-cliente.service.ts` → todo lo de `/api/mi-cuenta/**`

## 1. Seguridad y datos iniciales

- Agregar el rol `CLIENTE` en `data.sql` (y quitar `VENDEDOR`: el sistema solo tiene ADMIN y CLIENTE).
- En `SecurityConfig`:
  - `permitAll` para `POST /api/auth/registro`.
  - `hasRole("CLIENTE")` para `/api/mi-cuenta/**`.
  - El resto sigue con `hasRole("ADMIN")`.
- Agregar `tbl_cliente.id_usuario` (FK a `tbl_usuario`, UNIQUE, admite NULL), como dice el diccionario v1.3.
- En **todos** los endpoints de `/api/mi-cuenta/**` el cliente se obtiene del token (`AuthUser.idUsuario` →
  cliente), nunca de la URL ni del cuerpo. Si el pedido no es del cliente, responder 404.

## 2. Registro (R0.3)

`POST /api/auth/registro` (público)

```json
{
  "username": "maria.flores",
  "password": "********",
  "persona": {
    "nombres": "María Elena",
    "apellidoPaterno": "Flores",
    "apellidoMaterno": "Mendoza",
    "telefono": "987654321",
    "correo": "maria@correo.com"
  }
}
```

- Crea `tbl_persona` + `tbl_usuario` (rol CLIENTE) + `tbl_cliente` con `id_usuario`.
- **Si ya existe una persona con ese teléfono** (cliente registrado antes por la administradora por WhatsApp),
  reutilizar esa persona y su `tbl_cliente` en lugar de fallar por el UNIQUE (punto 21 de la revisión).
- Responde igual que el login: `AuthResponseDTO` (token + usuario), para que el cliente quede conectado.

## 3. Endpoints `/api/mi-cuenta` (rol CLIENTE)

| Método | Ruta | Cuerpo | Respuesta | Reutiliza |
|---|---|---|---|---|
| GET | `/api/mi-cuenta` | — | `ClienteResponseDTO` | ClienteService |
| PUT | `/api/mi-cuenta/perfil` | `PersonaRequestDTO` (`nombres`, apellidos, `telefono`, `correo`) | `ClienteResponseDTO` actualizado | Actualizar solo la persona ligada al cliente autenticado |
| POST | `/api/mi-cuenta/direcciones` | `DireccionClienteRequestDTO` | `DireccionClienteResponseDTO` | agregar **una** dirección sin tocar las demás |
| PUT | `/api/mi-cuenta/direcciones/{id}` | `DireccionClienteRequestDTO` | `DireccionClienteResponseDTO` | editar una direccion propia, respetando pedidos/entregas que ya la referencian |
| DELETE | `/api/mi-cuenta/direcciones/{id}` | -- | sin cuerpo | desactivar una direccion propia (baja logica; no borrar si tiene historial) |
| GET | `/api/mi-cuenta/medios-pago` | — | `MedioPagoResponseDTO[]` (solo activos) | MedioPagoService |
| GET | `/api/mi-cuenta/pedidos` | — | `PedidoResponseDTO[]` | `listarPorCliente` |
| POST | `/api/mi-cuenta/pedidos` | `{ observaciones, detalles }` (como `PedidoRequestDTO` sin `idCliente`) | `PedidoResponseDTO` | `PedidoService.registrar` con el cliente del token |
| GET | `/api/mi-cuenta/pedidos/{id}` | — | `PedidoResponseDTO` | `obtener` + verificación de dueño |
| GET | `/api/mi-cuenta/pedidos/{id}/historial` | — | `HistorialEstadoPedidoResponseDTO[]` | HistorialService |
| GET | `/api/mi-cuenta/pedidos/{id}/pagos` | — | `PagoResponseDTO[]` con estado de revisión y observación | `listarPorPedido` |
| POST | `/api/mi-cuenta/pedidos/{id}/pagos` | `{ idMedioPago, tipoPago, monto, numeroOperacion, comprobanteRuta, observaciones }` | `PagoResponseDTO` en `PENDIENTE_REVISION` | `PagoService.registrar` (fechaPago = ahora en el servidor) |
| PUT | `/api/mi-cuenta/pedidos/{id}/pagos/{idPago}/comprobante` | `{ comprobanteRuta }` | `PagoResponseDTO` actualizado a `PENDIENTE_REVISION` | Reemplazar el comprobante de un pago observado propio |
| GET | `/api/mi-cuenta/pedidos/{id}/entrega` | — | `EntregaResponseDTO` (404 si no hay) | `obtenerPorPedido` |
| POST | `/api/mi-cuenta/pedidos/{id}/entrega` | `{ idDireccionCliente, fechaEntrega, horaAproximada, observaciones }` | `EntregaResponseDTO` | `EntregaService.registrar` sin repartidor |
| POST | `/api/mi-cuenta/comprobantes` | multipart `archivo` (JPG/PNG ≤ 5 MB) | `{ "ruta": "/uploads/comprobantes/…" }` | `ArchivoStorageService.guardar(archivo, "comprobantes")` |
| POST | `/api/mi-cuenta/pedidos/{id}/detalle/{idDetalle}/imagen-referencia` | multipart `archivo` | `ImagenReferenciaResponseDTO` | ImagenReferenciaService |

El checkout llama, en este orden: crear pedido → subir imágenes de referencia → programar entrega →
subir comprobante → registrar adelanto. Los pagos del cliente quedan pendientes de revisión y no se
descuentan del saldo hasta su aprobación. Un pago observado muestra la explicación y permite subir un
nuevo archivo a `/api/mi-cuenta/comprobantes` y enviar su ruta al endpoint PUT anterior. Usa el
`montoAdelanto` que devuelve el backend, no uno calculado en el navegador. Si falla un paso después de
crear el pedido, el cliente lo completa desde "Mis pedidos".

La revisión administrativa usa `PATCH /api/pago/{idPago}/revision` con
`{ "estadoRevision": "APROBADO" }` o `{ "estadoRevision": "OBSERVADO", "observacion": "…" }`.
La respuesta del pago incluye `estadoRevision`, `observacionRevision`, `fechaRevision` e
`idUsuarioRevisor`. Solo pagos aprobados cuentan para el saldo y el cálculo de reembolsos; los
pagos antiguos y los registrados directamente por administración se consideran aprobados.

La seccion `/mi-cuenta` del frontend utiliza tambien `PUT /api/auth/password` para cambiar la contrasena y lista pedidos con `GET /api/mi-cuenta/pedidos`. Los endpoints de edicion de perfil y direcciones deben quedar protegidos con `hasRole("CLIENTE")` y resolver al propietario desde el token; nunca aceptar un id de cliente en el cuerpo.

## 4. Correcciones que el frontend ya tiene en cuenta (revisión de lógica)

- **Estados del pedido:** la interfaz solo ofrece PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO
  (y CANCELADO desde cualquiera de ellos). Muestra avisos si falta el adelanto o queda saldo. El backend
  todavía acepta cualquier salto, así que conviene replicar la regla en `PedidoServiceImpl.cambiarEstado`.
- **Editar un cliente** (`PUT /api/cliente/{id}`) borra y recrea sus direcciones. El formulario envía la
  lista completa y avisa del riesgo, pero hay que corregirlo en `ClienteServiceImpl.update`.
- **Stock:** el pedido no descuenta stock. El detalle del pedido muestra sus movimientos de kardex y el
  inventario permite registrar salidas ligadas a un pedido mientras no exista el descuento automático.
- **Comprobante del admin:** `PagoRequestDTO` solo recibe `comprobanteRuta` (texto). Si se agrega el endpoint
  de comprobantes, se puede reutilizar también en el detalle del pedido del admin.

## 5. CORS

En desarrollo no hace falta: `ng serve` usa `proxy.conf.json` y redirige `/api` y `/uploads` a
`http://localhost:8080`. Para desplegar el frontend en otro dominio, hay que declarar un bean
`CorsConfigurationSource` en `SecurityConfig` (hoy `.cors(withDefaults())` no tiene configuración).

import { Routes } from '@angular/router';
import { clienteGuard } from '../../core/auth/auth.guards';

/** Rutas de la tienda: carrito, checkout y seguimiento del cliente. */
export const pedidosRoutes: Routes = [
  {
    path: 'mi-cuenta',
    canActivate: [clienteGuard],
    title: 'Mi cuenta · Detallitos Dayi',
    loadComponent: () => import('./pages/cuenta-cliente/cuenta-cliente').then((m) => m.CuentaClientePage),
  },
  {
    path: 'carrito',
    title: 'Mi carrito · Detallitos Dayi',
    loadComponent: () => import('./pages/carrito/carrito').then((m) => m.Carrito),
  },
  {
    path: 'checkout',
    canActivate: [clienteGuard],
    title: 'Confirmar pedido · Detallitos Dayi',
    loadComponent: () => import('./pages/checkout/checkout').then((m) => m.Checkout),
  },
  {
    path: 'mis-pedidos',
    canActivate: [clienteGuard],
    title: 'Mis pedidos · Detallitos Dayi',
    loadComponent: () => import('./pages/mis-pedidos/mis-pedidos').then((m) => m.MisPedidos),
  },
  {
    path: 'mis-pedidos/:id',
    canActivate: [clienteGuard],
    title: 'Mis pedidos · Detallitos Dayi',
    loadComponent: () => import('./pages/mis-pedidos/mis-pedidos').then((m) => m.MisPedidos),
  },
];

/** /admin/pedidos */
export const pedidosAdminRoutes: Routes = [
  { path: 'cancelaciones', title: 'Cancelaciones · Detallitos Dayi', loadComponent: () => import('./pages/admin-cancelaciones').then(m => m.AdminCancelaciones) },
  {
    path: '',
    title: 'Pedidos · Detallitos Dayi',
    loadComponent: () => import('./pages/admin-pedidos/admin-pedidos').then((m) => m.AdminPedidos),
  },
  {
    path: 'nuevo',
    title: 'Nuevo pedido · Detallitos Dayi',
    loadComponent: () =>
      import('./pages/admin-pedido-nuevo/admin-pedido-nuevo').then((m) => m.AdminPedidoNuevo),
  },
  {
    path: ':id',
    title: 'Detalle del pedido · Detallitos Dayi',
    loadComponent: () =>
      import('./pages/admin-pedido-detalle/admin-pedido-detalle').then((m) => m.AdminPedidoDetalle),
  },
];

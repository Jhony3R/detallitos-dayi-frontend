import { Routes } from '@angular/router';

/** /admin/delivery — programación y seguimiento de entregas. */
export const entregasRoutes: Routes = [
  {
    path: '',
    title: 'Delivery · Detallitos Dayi',
    loadComponent: () => import('./pages/admin-delivery/admin-delivery').then((m) => m.AdminDelivery),
  },
];

/** /admin/repartidores */
export const repartidoresRoutes: Routes = [
  {
    path: '',
    title: 'Repartidores · Detallitos Dayi',
    loadComponent: () =>
      import('./pages/admin-repartidores/admin-repartidores').then((m) => m.AdminRepartidores),
  },
];

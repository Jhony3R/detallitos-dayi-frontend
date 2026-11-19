import { Routes } from '@angular/router';

/** /admin/clientes — directorio de clientes y direcciones. */
export const clientesRoutes: Routes = [
  {
    path: '',
    title: 'Clientes · Detallitos Dayi',
    loadComponent: () => import('./pages/admin-clientes/admin-clientes').then((m) => m.AdminClientes),
  },
];

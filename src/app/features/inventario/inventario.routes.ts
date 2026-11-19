import { Routes } from '@angular/router';

/** /admin/inventario — insumos, kardex y alertas de stock. */
export const inventarioRoutes: Routes = [
  {
    path: '',
    title: 'Inventario · Detallitos Dayi',
    loadComponent: () => import('./pages/admin-inventario/admin-inventario').then((m) => m.AdminInventario),
  },
];

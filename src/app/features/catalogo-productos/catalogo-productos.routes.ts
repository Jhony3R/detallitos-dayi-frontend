import { Routes } from '@angular/router';

/** /catalogo — tienda pública. */
export const catalogoProductosRoutes: Routes = [
  {
    path: '',
    title: 'Catálogo · Detallitos Dayi',
    loadComponent: () => import('./pages/catalogo-tienda/catalogo-tienda').then((m) => m.CatalogoTienda),
  },
  {
    path: ':id',
    title: 'Personalizar · Detallitos Dayi',
    loadComponent: () => import('./pages/personalizar/personalizar').then((m) => m.Personalizar),
  },
];

/** /admin/catalogo — productos, recetas, categorías, colores y complementos. */
export const catalogoAdminRoutes: Routes = [
  {
    path: '',
    title: 'Catálogo y recetas · Detallitos Dayi',
    loadComponent: () => import('./pages/admin-catalogo/admin-catalogo').then((m) => m.AdminCatalogo),
  },
];

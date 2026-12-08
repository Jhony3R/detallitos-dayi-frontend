import { Routes } from '@angular/router';
import { adminGuard } from './core/auth/auth.guards';
import { AdminLayout } from './core/layout/admin-layout';
import { TiendaLayout } from './core/layout/tienda-layout';
import { catalogoAdminRoutes, catalogoProductosRoutes } from './features/catalogo-productos/catalogo-productos.routes';
import { clientesRoutes } from './features/clientes/clientes.routes';
import { entregasRoutes, repartidoresRoutes } from './features/entregas/entregas.routes';
import { inventarioRoutes } from './features/inventario/inventario.routes';
import { pedidosAdminRoutes, pedidosRoutes } from './features/pedidos/pedidos.routes';
import { ajustesRoutes, seguridadRoutes } from './features/seguridad/seguridad.routes';

export const routes: Routes = [
  // Acceso (sin cabecera de tienda)
  { path: 'acceso', children: seguridadRoutes },

  // Tienda (cliente e invitados)
  {
    path: '',
    component: TiendaLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'catalogo' },
      { path: 'catalogo', children: catalogoProductosRoutes },
      ...pedidosRoutes,
      { path: 'terminos', title: 'Términos y condiciones', loadComponent: () => import('./features/legal/pages/terminos').then(m => m.TerminosPage) },
      { path: 'reclamos', title: 'Libro de reclamaciones', loadComponent: () => import('./features/legal/pages/reclamos').then(m => m.ReclamosPage) },
    ],
  },

  // Consola de administración (rol ADMIN)
  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [adminGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'pedidos' },
      { path: 'pedidos', children: pedidosAdminRoutes },
      { path: 'inventario', children: inventarioRoutes },
      { path: 'delivery', children: entregasRoutes },
      { path: 'repartidores', children: repartidoresRoutes },
      { path: 'clientes', children: clientesRoutes },
      { path: 'auditoria', loadComponent: () => import('./features/auditoria/pages/admin-auditoria/admin-auditoria').then((m) => m.AdminAuditoria) },
      { path: 'catalogo', children: catalogoAdminRoutes },
      { path: 'ajustes', children: ajustesRoutes },
      { path: 'legal', title: 'Términos y reclamaciones', loadComponent: () => import('./features/legal/pages/admin-legal').then(m => m.AdminLegal) },
    ],
  },

  { path: '**', redirectTo: 'catalogo' },
];

import { Routes } from '@angular/router';
import { invitadoGuard } from '../../core/auth/auth.guards';

/** /acceso — inicio de sesión y registro de clientes. */
export const seguridadRoutes: Routes = [
  {
    path: '',
    canActivate: [invitadoGuard],
    title: 'Acceso · Detallitos Dayi',
    loadComponent: () => import('./pages/acceso/acceso').then((m) => m.Acceso),
  },
];

/** /admin/ajustes — contraseña, unidades de medida y medios de pago. */
export const ajustesRoutes: Routes = [
  {
    path: '',
    title: 'Ajustes · Detallitos Dayi',
    loadComponent: () => import('./pages/ajustes/ajustes').then((m) => m.Ajustes),
  },
];

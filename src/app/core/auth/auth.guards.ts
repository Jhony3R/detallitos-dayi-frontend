import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Solo la administradora (rol ADMIN). */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.esAdmin()) {
    return true;
  }
  if (auth.autenticado()) {
    return router.parseUrl('/catalogo');
  }
  return router.createUrlTree(['/acceso'], { queryParams: { volver: state.url } });
};

/** Solo clientes con cuenta (rol CLIENTE). */
export const clienteGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.esCliente()) {
    return true;
  }
  if (auth.esAdmin()) {
    return router.parseUrl('/admin/pedidos');
  }
  return router.createUrlTree(['/acceso'], { queryParams: { volver: state.url } });
};

/** La pantalla de acceso no se muestra si ya hay sesión. */
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.autenticado() ? inject(Router).parseUrl(auth.rutaInicio()) : true;
};

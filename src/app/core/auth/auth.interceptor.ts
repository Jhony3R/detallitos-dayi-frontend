import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { ActividadService } from '../ui/actividad.service';

/** Añade el token JWT a las llamadas a /api y cierra la sesión si el backend responde 401. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const actividad = inject(ActividadService);
  const token = auth.token();
  const esApi = req.url.startsWith('/api/');
  const esUpload = req.url.startsWith('/uploads/');
  const esBackend = esApi || esUpload;
  const esAuthPublica =
    req.url === '/api/auth/login' ||
    req.url === '/api/auth/registro' ||
    req.url === '/api/auth/recuperar-password' ||
    req.url === '/api/auth/recuperar-password/confirmar';
  const esConsultaDniPublica = req.method === 'POST' && req.url === '/api/reclamos/consulta-dni';
  const esBackendNgrok = environment.apiBaseUrl.includes('.ngrok');
  const url = esBackend && environment.apiBaseUrl ? `${environment.apiBaseUrl}${req.url}` : req.url;
  const solicitud = url === req.url ? req : req.clone({ url });
  const headers: Record<string, string> = {};

  if (esBackend && esBackendNgrok) {
    headers['ngrok-skip-browser-warning'] = 'true';
  }
  if (esBackend && token && !esAuthPublica && !esConsultaDniPublica) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const peticion = Object.keys(headers).length ? solicitud.clone({ setHeaders: headers }) : solicitud;

  if (esApi) actividad.iniciar();

  return next(peticion).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && !esAuthPublica) {
        auth.sesionExpirada();
      }
      return throwError(() => err);
    }),
    finalize(() => { if (esApi) actividad.terminar(); }),
  );
};

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService password recovery', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests a recovery code with the registered email', () => {
    auth.solicitarRecuperacionPassword('cliente@example.com').subscribe();

    const request = http.expectOne('/api/auth/recuperar-password');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ correo: 'cliente@example.com' });
    request.flush({});
  });

  it('confirms the code and sends the new password to the confirmation endpoint', () => {
    auth.confirmarRecuperacionPassword({
      correo: 'cliente@example.com',
      codigo: '123456',
      passwordNueva: 'NuevaClave123',
    }).subscribe();

    const request = http.expectOne('/api/auth/recuperar-password/confirmar');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      correo: 'cliente@example.com',
      codigo: '123456',
      passwordNueva: 'NuevaClave123',
    });
    request.flush({});
  });
});

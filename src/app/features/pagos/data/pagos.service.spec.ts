import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PagosService } from './pagos.service';
import { estadoRevisionPago } from './pagos.models';

describe('PagosService payment review', () => {
  let pagos: PagosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    pagos = TestBed.inject(PagosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends an approval with the backend request shape', () => {
    pagos.revisar(42, { estadoRevision: 'APROBADO' }).subscribe();

    const request = http.expectOne('/api/pago/42/revision');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ estadoRevision: 'APROBADO' });
    request.flush({});
  });

  it('sends the explanation when a payment is observed', () => {
    pagos.revisar(42, { estadoRevision: 'OBSERVADO', observacion: 'La imagen no es legible.' }).subscribe();

    const request = http.expectOne('/api/pago/42/revision');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({
      estadoRevision: 'OBSERVADO',
      observacion: 'La imagen no es legible.',
    });
    request.flush({});
  });

  it('treats legacy payments without a review status as approved', () => {
    expect(estadoRevisionPago({})).toBe('APROBADO');
    expect(estadoRevisionPago({ estadoRevision: 'PENDIENTE_REVISION' })).toBe('PENDIENTE_REVISION');
  });
});

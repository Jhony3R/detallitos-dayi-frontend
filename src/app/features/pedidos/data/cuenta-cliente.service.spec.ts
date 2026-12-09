import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CuentaClienteService } from './cuenta-cliente.service';

describe('CuentaClienteService payment correction', () => {
  let cuenta: CuentaClienteService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    cuenta = TestBed.inject(CuentaClienteService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('replaces a payment receipt with the uploaded file path', () => {
    cuenta.actualizarComprobantePago(18, 42, '/uploads/comprobantes/nueva-imagen.jpg').subscribe();

    const request = http.expectOne('/api/mi-cuenta/pedidos/18/pagos/42/comprobante');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ comprobanteRuta: '/uploads/comprobantes/nueva-imagen.jpg' });
    request.flush({});
  });
});

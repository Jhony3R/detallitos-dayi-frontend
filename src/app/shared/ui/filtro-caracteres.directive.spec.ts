import { Component } from '@angular/core';
import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { FiltroCaracteresDirective } from './filtro-caracteres.directive';

@Component({
  standalone: true,
  imports: [FiltroCaracteresDirective],
  template: `
    <input filtroCaracteres="nombre">
    <input filtroCaracteres="telefono">
    <input filtroCaracteres="documento">
  `,
})
class FiltroCaracteresHost {}

describe('FiltroCaracteresDirective', () => {
  it('limita nombres, teléfonos y documentos a sus caracteres permitidos', () => {
    const fixture = TestBed.createComponent(FiltroCaracteresHost);
    fixture.detectChanges();

    const nombre = fixture.debugElement.query(By.css('input[filtroCaracteres="nombre"]'));
    const telefono = fixture.debugElement.query(By.css('input[filtroCaracteres="telefono"]'));
    const documento = fixture.debugElement.query(By.css('input[filtroCaracteres="documento"]'));

    nombre.nativeElement.value = 'María  López123';
    nombre.injector.get(FiltroCaracteresDirective).filtrar();
    expect(nombre.nativeElement.value).toBe('María López');

    telefono.nativeElement.value = '+51 987-654-321';
    telefono.injector.get(FiltroCaracteresDirective).filtrar();
    expect(telefono.nativeElement.value).toBe('+51987654321');

    documento.nativeElement.value = 'ab-12 34!?';
    documento.injector.get(FiltroCaracteresDirective).filtrar();
    expect(documento.nativeElement.value).toBe('AB-1234');

    fixture.destroy();
  });
});

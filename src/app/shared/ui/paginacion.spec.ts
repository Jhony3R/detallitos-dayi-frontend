import { describe, expect, it } from 'vitest';
import { elementosPagina } from './paginacion';

describe('elementosPagina', () => {
  it('devuelve los elementos de la página solicitada y permite una última página incompleta', () => {
    const registros = Array.from({ length: 12 }, (_, indice) => indice + 1);

    expect(elementosPagina(registros, 0, 10)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(elementosPagina(registros, 1, 10)).toEqual([11, 12]);
  });

  it('ajusta páginas fuera de rango y admite listas vacías', () => {
    expect(elementosPagina([1, 2, 3], 8, 2)).toEqual([3]);
    expect(elementosPagina([], 0, 10)).toEqual([]);
  });
});

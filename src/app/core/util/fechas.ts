// Utilidades de fecha para hablar con el backend (LocalDate / LocalTime / LocalDateTime sin zona).

const dos = (n: number) => String(n).padStart(2, '0');

/** 'yyyy-MM-dd' en hora local. */
export function hoyIso(base: Date = new Date()): string {
  return `${base.getFullYear()}-${dos(base.getMonth() + 1)}-${dos(base.getDate())}`;
}

/** 'yyyy-MM-ddTHH:mm:ss' en hora local, como espera un LocalDateTime. */
export function ahoraIsoLocal(base: Date = new Date()): string {
  return `${hoyIso(base)}T${dos(base.getHours())}:${dos(base.getMinutes())}:${dos(base.getSeconds())}`;
}

/** Suma días a una fecha 'yyyy-MM-dd'. */
export function sumarDias(fechaIso: string, dias: number): string {
  const [a, m, d] = fechaIso.split('-').map(Number);
  return hoyIso(new Date(a, m - 1, d + dias));
}

/** 'HH:mm' → 'HH:mm:00' (LocalTime). */
export function horaParaApi(hora: string): string {
  return hora.length === 5 ? `${hora}:00` : hora;
}

/** 'HH:mm:ss' → 'HH:mm'. */
export function horaCorta(hora: string | null | undefined): string {
  return hora ? hora.slice(0, 5) : '';
}

/** Horas sugeridas para la entrega (cada 30 min entre 08:00 y 20:00). */
export const HORAS_ENTREGA: string[] = Array.from({ length: 25 }, (_, i) => {
  const minutos = 8 * 60 + i * 30;
  return `${dos(Math.floor(minutos / 60))}:${dos(minutos % 60)}`;
});

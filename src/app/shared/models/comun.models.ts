// Tipos compartidos que devuelve la API de Detallitos Dayi (Spring Boot).
// Los montos llegan como número (BigDecimal serializado por Jackson).
// Las fechas llegan como texto ISO: LocalDate 'yyyy-MM-dd', LocalTime 'HH:mm:ss',
// LocalDateTime 'yyyy-MM-ddTHH:mm:ss'.

export interface Pagina<T> {
  contenido: T[];
  pagina: number;
  tamano: number;
  totalElementos: number;
  totalPaginas: number;
}

export interface Persona {
  idPersona: number;
  nombreCompleto: string;
  telefono: string | null;
  correo: string | null;
}

export interface PersonaRequest {
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  telefono: string | null;
  correo: string | null;
}

/** Cuerpo de error del GlobalExceptionHandler del backend. */
export interface ErrorApi {
  timestamp?: string;
  status: number;
  error?: string;
  message?: string;
  path?: string;
  errors?: { field: string; message: string }[];
}

/** Registro de una operación de escritura exitosa en la API. */
export interface RegistroAuditoria {
  id?: number;
  idAuditoria?: number;
  accion?: string;
  recurso?: string;
  idRecurso?: number | string | null;
  idUsuario?: number | null;
  id_usuario?: number | null;
  username?: string | null;
  usuario?: string | { username?: string; nombre?: string } | null;
  ip?: string | null;
  navegador?: string | null;
  userAgent?: string | null;
  user_agent?: string | null;
  metodo?: string;
  ruta?: string;
  fecha?: string;
  fechaCreacion?: string;
  fechaEvento?: string;
  fecha_evento?: string;
  [campo: string]: unknown;
}

/** Evento de seguridad, por ejemplo un acceso rechazado o un límite excedido. */
export interface EventoSeguridad {
  id?: number;
  idEventoSeguridad?: number;
  tipo?: string;
  username?: string | null;
  usuarioIntentado?: string | null;
  identidadIntentada?: string | null;
  identificador?: string | null;
  idUsuario?: number | null;
  id_usuario?: number | null;
  usuario?: string | { username?: string; nombre?: string } | null;
  ip?: string | null;
  ruta?: string;
  navegador?: string | null;
  userAgent?: string | null;
  user_agent?: string | null;
  metodo?: string;
  codigoHttp?: number;
  estadoHttp?: number;
  estado_http?: number;
  fecha?: string;
  fechaCreacion?: string;
  fechaEvento?: string;
  fecha_evento?: string;
  [campo: string]: unknown;
}

export interface PaginaApi<T> {
  contenido: T[];
  totalElementos: number | null;
}

export function adaptarPagina<T>(respuesta: unknown): PaginaApi<T> {
  if (Array.isArray(respuesta)) return { contenido: respuesta as T[], totalElementos: null };
  if (!respuesta || typeof respuesta !== 'object') return { contenido: [], totalElementos: 0 };

  const pagina = respuesta as Record<string, unknown>;
  const contenido = pagina['content'] ?? pagina['contenido'] ?? pagina['items'] ?? pagina['registros'] ?? pagina['data'];
  const total = pagina['totalElements'] ?? pagina['totalElementos'] ?? pagina['total'];
  return {
    contenido: Array.isArray(contenido) ? contenido as T[] : [],
    totalElementos: typeof total === 'number' ? total : null,
  };
}

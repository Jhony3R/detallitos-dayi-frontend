// Modelos del catálogo (tbl_producto, tbl_categoria_producto, tbl_color, tbl_complemento, recetas).

export interface Categoria {
  idCategoriaProducto: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
}

export interface Color {
  idColor: number;
  nombre: string;
  codigoHex: string | null;
  activo: boolean;
}

/** Complemento tal como lo ve el cliente (GET /api/catalogo/complementos). */
export interface ComplementoPublico {
  idComplemento: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
}

/** Complemento completo para la administradora. */
export interface Complemento extends ComplementoPublico {
  idInsumo: number | null;
  activo: boolean;
}

export interface ProductoImagen {
  idProductoImagen: number;
  idProducto: number;
  urlImagen: string;
  esPrincipal: boolean;
  orden: number | null;
}

/** Tarjeta del catálogo público. */
export interface ProductoResumen {
  idProducto: number;
  nombre: string;
  precio: number;
  idCategoriaProducto: number;
  categoriaProducto: string;
  imagenPrincipal: string | null;
  disponible: boolean;
}

/** Ficha pública de un producto. */
export interface ProductoDetalle {
  idProducto: number;
  nombre: string;
  descripcion: string | null;
  caracteristicas: string | null;
  precio: number;
  categoriaProducto: Categoria;
  disponible: boolean;
  cantidadMaximaPedido?: number | null;
  productoImagen: ProductoImagen[];
  productoColor: Color[];
}

export function maximoPedidoProducto(producto: Pick<ProductoDetalle, 'disponible' | 'cantidadMaximaPedido'>): number {
  if (!producto.disponible) {
    return 0;
  }
  const maximo = producto.cantidadMaximaPedido;
  return typeof maximo === 'number' && Number.isFinite(maximo) && maximo >= 0 ? Math.floor(maximo) : 1;
}

/** Producto completo para la administradora. */
export interface ProductoAdmin {
  idProducto: number;
  idCategoriaProducto: number;
  categoriaProducto: string;
  nombre: string;
  descripcion: string | null;
  caracteristicas: string | null;
  precio: number;
  stockDisponible: number | null;
  activo: boolean;
  disponible: boolean;
  productoImagen: ProductoImagen[];
  productoColor: Color[];
}

export interface ProductoRequest {
  idCategoriaProducto: number;
  nombre: string;
  descripcion: string | null;
  caracteristicas: string | null;
  precio: number;
  stockDisponible: number;
  idsColores: number[];
}

export type OrdenCatalogo = 'recientes' | 'precio_asc' | 'precio_desc' | 'nombre';

export interface FiltrosCatalogo {
  idCategoria?: number | null;
  precioMin?: number | null;
  precioMax?: number | null;
  texto?: string | null;
  soloDisponibles?: boolean;
  orden?: OrdenCatalogo;
  page?: number;
  size?: number;
}

export interface RecetaItem {
  idRecetaProducto: number;
  idProducto: number;
  idInsumo: number;
  nombreInsumo: string;
  unidadMedida: string;
  cantidadRequerida: number;
}

export interface DisponibilidadInsumo {
  idInsumo: number;
  nombreInsumo: string;
  unidadMedida: string;
  stockActual: number;
  cantidadRequerida: number;
  unidadesElaborables: number;
  suficienteParaStock: boolean;
}

export interface DisponibilidadProducto {
  idProducto: number;
  nombreProducto: string;
  stockDisponible: number | null;
  maximoElaborable: number | null;
  disponible: boolean;
  detallesReceta: DisponibilidadInsumo[];
}

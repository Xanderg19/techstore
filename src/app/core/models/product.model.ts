export interface Product {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  imagen: string;
  categoria: string;
  descripcion: string;
  etiqueta: string;
  rating: number;
  reviews: number;
}

export interface CartItem {
  id: number;
  nombre: string;
  precio: number;
  imagen: string;
  qty: number;
}

export interface Usuario {
  nombre: string;
  correo: string;
  telefono: string;
  createdAt?: string;
}

export type OrigenIngreso = 'venta' | 'manual';
export type CategoriaEgreso = 'inventario' | 'operacion' | 'marketing' | 'servicios' | 'otro';

export interface Ingreso {
  id: string;
  fecha: string;
  concepto: string;
  monto: number;
  origen: OrigenIngreso;
  referencia?: string;
}

export interface Egreso {
  id: string;
  fecha: string;
  concepto: string;
  monto: number;
  categoria: CategoriaEgreso;
}

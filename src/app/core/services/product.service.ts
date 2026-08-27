import { Injectable, signal } from '@angular/core';
import { Product } from '../models/product.model';

const API_PRODUCTS_URL = "http://localhost:8080/products";

const PRODUCT_METADATA: { [key: string]: { imagen: string; categoria: string; descripcion: string; etiqueta: string } } = {
  "laptop": {
    imagen: "imagenes/laptop.jpg",
    categoria: "hardware",
    descripcion: "Intel Core i7, 16GB RAM, SSD 512GB. Rendimiento excepcional para cualquier juego.",
    etiqueta: "Más Vendido"
  },
  "teclado": {
    imagen: "imagenes/teclado gamer.jpeg",
    categoria: "perifericos",
    descripcion: "Iluminación RGB totalmente configurable, switches mecánicos de alta durabilidad.",
    etiqueta: "Nuevo"
  },
  "mouse": {
    imagen: "imagenes/mousegamer.jpeg",
    categoria: "perifericos",
    descripcion: "Sensor óptico de alta precisión ideal para eSports y largas sesiones de trabajo.",
    etiqueta: "Oferta"
  },
  "monitor": {
    imagen: "imagenes/monitor.jpg",
    categoria: "hardware",
    descripcion: "Pantalla IPS Full HD con frecuencia de actualización optimizada para juego fluido.",
    etiqueta: "Recomendado"
  },
  "audifono": {
    imagen: "imagenes/audifono gamer.jpeg",
    categoria: "perifericos",
    descripcion: "Sonido envolvente 7.1 posicional, micrófono retráctil y almohadillas viscoelásticas.",
    etiqueta: "Popular"
  },
  "audífonos": {
    imagen: "imagenes/audifono gamer.jpeg",
    categoria: "perifericos",
    descripcion: "Sonido envolvente 7.1 posicional, micrófono retráctil y almohadillas viscoelásticas.",
    etiqueta: "Popular"
  }
};

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  productos = signal<Product[]>([]);
  loading = signal<boolean>(false);
  error = signal<string | null>(null);

  async fetchProductos(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const response = await fetch(API_PRODUCTS_URL);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      
      const mapped: Product[] = data.map((p: any) => {
        const nameLower = p.name.toLowerCase();
        
        let metadata = {
          imagen: "imagenes/default.jpg",
          categoria: "hardware",
          descripcion: `Dispositivo premium ${p.name}. Stock disponible: ${p.stock} unidades.`,
          etiqueta: p.stock < 5 ? "Pocas Unidades" : "Nuevo"
        };

        for (const key in PRODUCT_METADATA) {
          if (nameLower.includes(key)) {
            metadata = { ...metadata, ...PRODUCT_METADATA[key] };
            break;
          }
        }

        return {
          id: p.id,
          nombre: p.name,
          precio: p.price,
          stock: p.stock,
          imagen: metadata.imagen,
          categoria: metadata.categoria,
          descripcion: metadata.descripcion,
          etiqueta: metadata.etiqueta,
          rating: 5,
          reviews: Math.floor(Math.random() * 100) + 15
        };
      });

      this.productos.set(mapped);
    } catch (err: any) {
      console.error("Error al cargar los productos:", err);
      this.error.set(err.message || "Error al cargar el catálogo de productos");
      throw err;
    } finally {
      this.loading.set(false);
    }
  }
}

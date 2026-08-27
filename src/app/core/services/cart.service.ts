import { Injectable, signal, computed } from '@angular/core';
import { CartItem } from '../models/product.model';

const API_BASE_URL = "http://localhost:8080/orders";

@Injectable({
  providedIn: 'root'
})
export class CartService {
  carrito = signal<CartItem[]>([]);
  couponApplied = signal<boolean>(false);
  couponCode = signal<string>('');

  constructor() {
    this.loadCart();
  }

  // Computed fields
  totalItems = computed(() => {
    return this.carrito().reduce((sum, item) => sum + item.qty, 0);
  });

  subtotal = computed(() => {
    return this.carrito().reduce((sum, item) => sum + (item.precio * item.qty), 0);
  });

  discount = computed(() => {
    return this.couponApplied() ? this.subtotal() * 0.1 : 0;
  });

  shipping = computed(() => {
    const sub = this.subtotal();
    if (sub > 0 && sub < 100) {
      return 10;
    }
    return 0; // free shipping if subtotal >= 100 or subtotal == 0
  });

  grandTotal = computed(() => {
    return (this.subtotal() - this.discount()) + this.shipping();
  });

  loadCart() {
    try {
      const storedCart = localStorage.getItem("ts_carrito");
      if (storedCart) {
        this.carrito.set(JSON.parse(storedCart));
      }
      const storedCoupon = localStorage.getItem("ts_coupon");
      if (storedCoupon === "true") {
        this.couponApplied.set(true);
        this.couponCode.set("WELCOME10");
      }
    } catch (e) {
      this.carrito.set([]);
    }
  }

  saveCart() {
    localStorage.setItem("ts_carrito", JSON.stringify(this.carrito()));
    localStorage.setItem("ts_coupon", this.couponApplied().toString());
  }

  agregar(id: number, nombre: string, precio: number, imagen: string) {
    this.carrito.update(items => {
      const existingIndex = items.findIndex(item => item.id === id);
      if (existingIndex > -1) {
        const updated = [...items];
        updated[existingIndex] = {
          ...updated[existingIndex],
          qty: updated[existingIndex].qty + 1
        };
        return updated;
      } else {
        return [...items, { id, nombre, precio, imagen, qty: 1 }];
      }
    });
    this.saveCart();
  }

  cambiarCantidad(index: number, delta: number) {
    this.carrito.update(items => {
      const updated = [...items];
      updated[index] = {
        ...updated[index],
        qty: updated[index].qty + delta
      };
      if (updated[index].qty <= 0) {
        updated.splice(index, 1);
      }
      return updated;
    });
    this.saveCart();
  }

  eliminar(index: number) {
    this.carrito.update(items => {
      const updated = [...items];
      updated.splice(index, 1);
      return updated;
    });
    this.saveCart();
  }

  applyCoupon(code: string): { success: boolean; message: string } {
    const cleanedCode = code.trim().toUpperCase();
    if (cleanedCode === "WELCOME10") {
      this.couponApplied.set(true);
      this.couponCode.set("WELCOME10");
      this.saveCart();
      return { success: true, message: "¡Cupón WELCOME10 aplicado! 10% de descuento." };
    } else {
      this.couponApplied.set(false);
      this.couponCode.set("");
      this.saveCart();
      return { success: false, message: "Código de cupón inválido." };
    }
  }

  clearCoupon() {
    this.couponApplied.set(false);
    this.couponCode.set('');
    this.saveCart();
  }

  async procesarPago(): Promise<number> {
    if (this.carrito().length === 0) {
      throw new Error("El carrito está vacío");
    }

    // 1. Create order
    const createResponse = await fetch(API_BASE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      }
    });

    if (!createResponse.ok) {
      throw new Error(`No se pudo crear la orden (Status: ${createResponse.status})`);
    }

    const orderDTO = await createResponse.json();
    const orderId = orderDTO.orderId;

    // 2. Add items to order
    for (const item of this.carrito()) {
      const itemResponse = await fetch(`${API_BASE_URL}/${orderId}/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          productoId: item.id,
          cantidad: item.qty
        })
      });

      if (!itemResponse.ok) {
        throw new Error(`Error al agregar producto: ${item.nombre} (Status: ${itemResponse.status})`);
      }
    }

    // 3. Confirm order
    const confirmResponse = await fetch(`${API_BASE_URL}/${orderId}/confirm`, {
      method: "POST"
    });

    if (!confirmResponse.ok) {
      throw new Error(`Error al confirmar la orden #${orderId} (Status: ${confirmResponse.status})`);
    }

    // Clear cart
    this.carrito.set([]);
    this.couponApplied.set(false);
    this.couponCode.set('');
    this.saveCart();

    return orderId;
  }
}

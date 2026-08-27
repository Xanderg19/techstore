import { Injectable, signal, computed } from '@angular/core';
import { Egreso, Ingreso, CategoriaEgreso } from '../models/product.model';

const INGRESOS_KEY = 'ts_ingresos';
const EGRESOS_KEY = 'ts_egresos';

@Injectable({
  providedIn: 'root'
})
export class FinanceService {
  ingresos = signal<Ingreso[]>([]);
  egresos = signal<Egreso[]>([]);

  totalIngresos = computed(() => this.ingresos().reduce((sum, i) => sum + i.monto, 0));
  totalEgresos = computed(() => this.egresos().reduce((sum, e) => sum + e.monto, 0));
  saldo = computed(() => this.totalIngresos() - this.totalEgresos());

  constructor() {
    this.load();
  }

  private load() {
    this.ingresos.set(this.readList<Ingreso>(INGRESOS_KEY));
    this.egresos.set(this.readList<Egreso>(EGRESOS_KEY));
  }

  private readList<T>(key: string): T[] {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private persist() {
    localStorage.setItem(INGRESOS_KEY, JSON.stringify(this.ingresos()));
    localStorage.setItem(EGRESOS_KEY, JSON.stringify(this.egresos()));
  }

  private nextId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  addIngresoFromSale(orderId: number | string, concepto: string, monto: number) {
    const ingreso: Ingreso = {
      id: this.nextId('ing'),
      fecha: new Date().toISOString(),
      concepto,
      monto: Number(monto.toFixed(2)),
      origen: 'venta',
      referencia: String(orderId)
    };
    this.ingresos.update(list => [ingreso, ...list]);
    this.persist();
  }

  addIngresoManual(concepto: string, monto: number) {
    const ingreso: Ingreso = {
      id: this.nextId('ing'),
      fecha: new Date().toISOString(),
      concepto: concepto.trim(),
      monto: Number(monto.toFixed(2)),
      origen: 'manual'
    };
    this.ingresos.update(list => [ingreso, ...list]);
    this.persist();
  }

  addEgreso(concepto: string, monto: number, categoria: CategoriaEgreso) {
    const egreso: Egreso = {
      id: this.nextId('egr'),
      fecha: new Date().toISOString(),
      concepto: concepto.trim(),
      monto: Number(monto.toFixed(2)),
      categoria
    };
    this.egresos.update(list => [egreso, ...list]);
    this.persist();
  }

  removeIngreso(id: string) {
    this.ingresos.update(list => list.filter(i => i.id !== id));
    this.persist();
  }

  removeEgreso(id: string) {
    this.egresos.update(list => list.filter(e => e.id !== id));
    this.persist();
  }
}

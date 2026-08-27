import { Component, OnInit, signal, computed, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProductService } from './core/services/product.service';
import { CartService } from './core/services/cart.service';
import { ThemeService } from './core/services/theme.service';
import { ToastService } from './core/services/toast.service';
import { ClientReportService } from './core/services/client-report.service';
import { FinanceService } from './core/services/finance.service';
import { FinanceReportService } from './core/services/finance-report.service';
import { Product, Usuario, CategoriaEgreso } from './core/models/product.model';

import { DecimalPipe } from '@angular/common';

@Component({
  selector: 'app-root',
  imports: [FormsModule, DecimalPipe],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  // Navigation & Category states
  activeCategory = signal<string>('todos');
  searchWord = signal<string>('');
  activeSort = signal<string>('defecto');
  mobileMenuOpen = signal<boolean>(false);

  // Cart drawer & checkout modal state
  cartDrawerOpen = signal<boolean>(false);
  checkoutModalOpen = signal<boolean>(false);
  checkoutOrderId = signal<string>('');
  checkoutTotal = signal<string>('');

  // Register form state
  regNombre = signal<string>('');
  regCorreo = signal<string>('');
  regTelefono = signal<string>('');
  regPassword = signal<string>('');
  
  passwordStrength = computed(() => {
    const pass = this.regPassword();
    if (pass.length === 0) return 0;
    let strength = 0;
    if (pass.length >= 6) strength++;
    if (pass.match(/[a-z]/) && pass.match(/[A-Z]/)) strength++;
    if (pass.match(/[0-9]/)) strength++;
    if (pass.match(/[^a-zA-Z0-9]/)) strength++;
    return strength;
  });
  
  // Register validations
  regFormValid = computed(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return this.regNombre().trim().length >= 3 &&
           emailRegex.test(this.regCorreo().trim()) &&
           this.regTelefono().trim().length >= 7 &&
           this.regPassword().length > 0;
  });

  // Client registry list & management
  usuarios = signal<Usuario[]>([]);
  showUsuariosTable = signal<boolean>(false);
  filterUsuarioWord = signal<string>('');

  // Edit client modal state
  editModalOpen = signal<boolean>(false);
  editIndex = signal<number>(-1);
  editNombre = signal<string>('');
  editCorreo = signal<string>('');
  editTelefono = signal<string>('');

  // Contact form state
  contactNombre = signal<string>('');
  contactCorreo = signal<string>('');
  contactMensaje = signal<string>('');

  // Coupon input
  couponInputText = signal<string>('');

  // Filtered and sorted products
  filteredProducts = computed(() => {
    const all = this.productService.productos();
    const cat = this.activeCategory();
    const search = this.searchWord().toLowerCase().trim();
    const sort = this.activeSort();

    let filtered = all.filter(p => {
      const matchesCat = cat === 'todos' || p.categoria === cat;
      const matchesSearch = p.nombre.toLowerCase().includes(search) || p.descripcion.toLowerCase().includes(search);
      return matchesCat && matchesSearch;
    });

    if (sort === 'precio-asc') {
      filtered.sort((a, b) => a.precio - b.precio);
    } else if (sort === 'precio-desc') {
      filtered.sort((a, b) => b.precio - a.precio);
    } else if (sort === 'rating-desc') {
      filtered.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    }
    return filtered;
  });

  // Filtered registered users
  filteredUsuarios = computed(() => {
    const list = this.usuarios();
    const search = this.filterUsuarioWord().toLowerCase().trim();
    return list.map((u, i) => ({ ...u, originalIndex: i }))
               .filter(u => u.nombre.toLowerCase().includes(search) || 
                            u.correo.toLowerCase().includes(search) || 
                            u.telefono.toLowerCase().includes(search));
  });

  reportClienteWord = signal<string>('');
  reportSort = signal<'nombre' | 'correo' | 'reciente'>('nombre');

  reporteClientes = computed(() => {
    const search = this.reportClienteWord().toLowerCase().trim();
    const sort = this.reportSort();
    let rows = this.usuarios()
      .map((u, i) => ({ ...u, originalIndex: i }))
      .filter(u =>
        u.nombre.toLowerCase().includes(search) ||
        u.correo.toLowerCase().includes(search) ||
        u.telefono.toLowerCase().includes(search) ||
        this.clientReportService.emailDomain(u.correo).includes(search)
      );

    rows = [...rows].sort((a, b) => {
      if (sort === 'correo') return a.correo.localeCompare(b.correo, 'es');
      if (sort === 'reciente') {
        return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
      }
      return a.nombre.localeCompare(b.nombre, 'es');
    });
    return rows;
  });

  reporteStats = computed(() =>
    this.clientReportService.stats(this.usuarios(), this.reporteClientes())
  );

  reportTab = signal<'clientes' | 'ingresos' | 'egresos'>('clientes');
  reportIngresoWord = signal<string>('');
  reportEgresoWord = signal<string>('');
  reportIngresoSort = signal<'reciente' | 'monto'>('reciente');
  reportEgresoSort = signal<'reciente' | 'monto'>('reciente');

  ingConcepto = signal<string>('');
  ingMonto = signal<string>('');
  egrConcepto = signal<string>('');
  egrMonto = signal<string>('');
  egrCategoria = signal<CategoriaEgreso>('inventario');

  reporteIngresos = computed(() => {
    const search = this.reportIngresoWord().toLowerCase().trim();
    const sort = this.reportIngresoSort();
    let rows = this.financeService.ingresos().filter(row =>
      row.concepto.toLowerCase().includes(search) ||
      row.origen.toLowerCase().includes(search) ||
      (row.referencia ?? '').toLowerCase().includes(search) ||
      this.financeReportService.etiquetaOrigen(row.origen).toLowerCase().includes(search)
    );
    rows = [...rows].sort((a, b) => {
      if (sort === 'monto') return b.monto - a.monto;
      return b.fecha.localeCompare(a.fecha);
    });
    return rows;
  });

  reporteEgresos = computed(() => {
    const search = this.reportEgresoWord().toLowerCase().trim();
    const sort = this.reportEgresoSort();
    let rows = this.financeService.egresos().filter(row =>
      row.concepto.toLowerCase().includes(search) ||
      row.categoria.toLowerCase().includes(search) ||
      this.financeReportService.etiquetaCategoria(row.categoria).toLowerCase().includes(search)
    );
    rows = [...rows].sort((a, b) => {
      if (sort === 'monto') return b.monto - a.monto;
      return b.fecha.localeCompare(a.fecha);
    });
    return rows;
  });

  reporteIngresoStats = computed(() =>
    this.financeReportService.stats(this.financeService.ingresos(), this.reporteIngresos())
  );

  reporteEgresoStats = computed(() =>
    this.financeReportService.stats(this.financeService.egresos(), this.reporteEgresos())
  );

  constructor(
    protected productService: ProductService,
    protected cartService: CartService,
    protected themeService: ThemeService,
    protected toastService: ToastService,
    protected clientReportService: ClientReportService,
    protected financeService: FinanceService,
    protected financeReportService: FinanceReportService
  ) {
    // Sync coupon text with CartService
    effect(() => {
      this.couponInputText.set(this.cartService.couponCode());
    }, { allowSignalWrites: true });
  }

  ngOnInit() {
    this.productService.fetchProductos().catch(() => {
      this.toastService.show("Error al cargar el catálogo de productos ❌", "error");
    });
    this.loadUsuarios();
  }

  // Load clients from localStorage
  loadUsuarios() {
    try {
      const listStr = localStorage.getItem('usuarios');
      if (listStr) {
        this.usuarios.set(JSON.parse(listStr));
      }
    } catch (e) {
      this.usuarios.set([]);
    }
  }

  saveUsuarios() {
    localStorage.setItem('usuarios', JSON.stringify(this.usuarios()));
  }

  // Cart operations
  agregarAlCarrito(product: Product) {
    this.cartService.agregar(product.id, product.nombre, product.precio, product.imagen);
    this.toastService.show(`Añadido: ${product.nombre} al carrito ✔️`, 'success');
    this.cartDrawerOpen.set(true);
  }

  cambiarCantidadCarrito(index: number, delta: number) {
    this.cartService.cambiarCantidad(index, delta);
  }

  eliminarDelCarrito(index: number, name: string) {
    this.cartService.eliminar(index);
    this.toastService.show(`Removido: ${name} del carrito`, 'warning');
  }

  aplicarCupon() {
    const res = this.cartService.applyCoupon(this.couponInputText());
    if (res.success) {
      this.toastService.show("Descuento del 10% aplicado con éxito ✔️", "success");
    } else {
      this.toastService.show("El cupón ingresado no es válido ❌", "error");
    }
  }

  // Checkout payment
  isPaying = signal<boolean>(false);
  async pagar() {
    if (this.cartService.carrito().length === 0) {
      this.toastService.show("El carrito está vacío ❌", "error");
      return;
    }
    this.isPaying.set(true);
    try {
      const items = this.cartService.carrito();
      const total = this.cartService.grandTotal();
      const concepto = items.length === 1
        ? `Venta: ${items[0].nombre} x${items[0].qty}`
        : `Venta de ${items.length} productos (${this.cartService.totalItems()} unidades)`;

      const orderId = await this.cartService.procesarPago();
      this.financeService.addIngresoFromSale(orderId, concepto, total);
      this.checkoutTotal.set(total.toFixed(2));
      this.checkoutOrderId.set(`#TS-${orderId}`);
      this.cartDrawerOpen.set(false);
      this.checkoutModalOpen.set(true);
      this.toastService.show("¡Orden procesada y confirmada con éxito! ✔️", "success");
      this.couponInputText.set('');
    } catch (error: any) {
      console.error(error);
      this.toastService.show(`Error al procesar el pago: ${error.message} ❌`, "error");
    } finally {
      this.isPaying.set(false);
    }
  }

  // Client registration
  registrarCliente() {
    if (!this.regFormValid()) {
      this.toastService.show("Por favor corrige los campos indicados en rojo ❌", "error");
      return;
    }
    const nuevo: Usuario = {
      nombre: this.regNombre().trim(),
      correo: this.regCorreo().trim(),
      telefono: this.regTelefono().trim(),
      createdAt: new Date().toISOString()
    };
    this.usuarios.update(list => [...list, nuevo]);
    this.saveUsuarios();

    this.toastService.show("Cliente registrado correctamente ✔️", "success");

    // Reset form
    this.regNombre.set('');
    this.regCorreo.set('');
    this.regTelefono.set('');
    this.regPassword.set('');

    if (this.showUsuariosTable()) {
      this.showUsuariosTable.set(false);
      setTimeout(() => this.showUsuariosTable.set(true), 50);
    }
  }

  eliminarUsuario(index: number) {
    const user = this.usuarios()[index];
    if (confirm(`¿Está seguro de eliminar al cliente "${user.nombre}"?`)) {
      this.usuarios.update(list => {
        const updated = [...list];
        updated.splice(index, 1);
        return updated;
      });
      this.saveUsuarios();
      this.toastService.show(`Cliente "${user.nombre}" eliminado con éxito.`, "warning");
    }
  }

  editarClienteTrigger(index: number) {
    const user = this.usuarios()[index];
    this.editIndex.set(index);
    this.editNombre.set(user.nombre);
    this.editCorreo.set(user.correo);
    this.editTelefono.set(user.telefono);
    this.editModalOpen.set(true);
  }

  guardarEdicion() {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (this.editNombre().trim().length < 3 || 
        !emailRegex.test(this.editCorreo().trim()) || 
        this.editTelefono().trim().length < 7) {
      return;
    }

    const idx = this.editIndex();
    this.usuarios.update(list => {
      const updated = [...list];
      updated[idx] = {
        ...updated[idx],
        nombre: this.editNombre().trim(),
        correo: this.editCorreo().trim(),
        telefono: this.editTelefono().trim()
      };
      return updated;
    });
    this.saveUsuarios();
    
    this.toastService.show("Cliente actualizado correctamente ✔️", "success");
    this.editModalOpen.set(false);
  }

  // Contact form submission
  enviarMensaje() {
    if (this.contactNombre().trim() === "" || 
        this.contactCorreo().trim() === "" || 
        this.contactMensaje().trim() === "") {
      this.toastService.show("Por favor completa los campos del mensaje ❌", "error");
      return;
    }

    this.toastService.show("¡Mensaje enviado con éxito! Nos comunicaremos contigo en breve. ✉️", "success");
    this.contactNombre.set('');
    this.contactCorreo.set('');
    this.contactMensaje.set('');
  }

  setReportSort(value: string) {
    if (value === 'nombre' || value === 'correo' || value === 'reciente') {
      this.reportSort.set(value);
    }
  }

  exportarReporteClientesPdf() {
    const rows = this.reporteClientes();
    if (rows.length === 0) {
      this.toastService.show('No hay clientes para exportar en el reporte ❌', 'error');
      return;
    }
    this.clientReportService.exportPdf(rows, this.reporteStats(), this.reportClienteWord());
    this.toastService.show('Reporte de clientes exportado a PDF ✔️', 'success');
  }

  registrarIngresoManual() {
    const concepto = this.ingConcepto().trim();
    const monto = Number(this.ingMonto());
    if (concepto.length < 3 || !Number.isFinite(monto) || monto <= 0) {
      this.toastService.show('Indica un concepto y un monto válido ❌', 'error');
      return;
    }
    this.financeService.addIngresoManual(concepto, monto);
    this.ingConcepto.set('');
    this.ingMonto.set('');
    this.toastService.show('Ingreso registrado ✔️', 'success');
  }

  registrarEgreso() {
    const concepto = this.egrConcepto().trim();
    const monto = Number(this.egrMonto());
    if (concepto.length < 3 || !Number.isFinite(monto) || monto <= 0) {
      this.toastService.show('Indica un concepto y un monto válido ❌', 'error');
      return;
    }
    this.financeService.addEgreso(concepto, monto, this.egrCategoria());
    this.egrConcepto.set('');
    this.egrMonto.set('');
    this.egrCategoria.set('inventario');
    this.toastService.show('Egreso registrado ✔️', 'success');
  }

  eliminarIngreso(id: string) {
    this.financeService.removeIngreso(id);
    this.toastService.show('Ingreso eliminado', 'warning');
  }

  eliminarEgreso(id: string) {
    this.financeService.removeEgreso(id);
    this.toastService.show('Egreso eliminado', 'warning');
  }

  setReportIngresoSort(value: string) {
    if (value === 'reciente' || value === 'monto') {
      this.reportIngresoSort.set(value);
    }
  }

  setReportEgresoSort(value: string) {
    if (value === 'reciente' || value === 'monto') {
      this.reportEgresoSort.set(value);
    }
  }

  setEgresoCategoria(value: string) {
    const allowed: CategoriaEgreso[] = ['inventario', 'operacion', 'marketing', 'servicios', 'otro'];
    if (allowed.includes(value as CategoriaEgreso)) {
      this.egrCategoria.set(value as CategoriaEgreso);
    }
  }

  exportarReporteIngresosPdf() {
    const rows = this.reporteIngresos();
    if (rows.length === 0) {
      this.toastService.show('No hay ingresos para exportar en el reporte ❌', 'error');
      return;
    }
    this.financeReportService.exportIngresosPdf(rows, this.reporteIngresoStats(), this.reportIngresoWord());
    this.toastService.show('Reporte de ingresos exportado a PDF ✔️', 'success');
  }

  exportarReporteEgresosPdf() {
    const rows = this.reporteEgresos();
    if (rows.length === 0) {
      this.toastService.show('No hay egresos para exportar en el reporte ❌', 'error');
      return;
    }
    this.financeReportService.exportEgresosPdf(rows, this.reporteEgresoStats(), this.reportEgresoWord());
    this.toastService.show('Reporte de egresos exportado a PDF ✔️', 'success');
  }
}

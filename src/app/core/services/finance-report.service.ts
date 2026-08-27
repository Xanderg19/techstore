import { Injectable } from '@angular/core';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Egreso, Ingreso } from '../models/product.model';

export interface MoneyReportStats {
  registros: number;
  coincidencias: number;
  total: number;
  filtrado: number;
  promedio: number;
}

@Injectable({
  providedIn: 'root'
})
export class FinanceReportService {
  formatDate(iso?: string): string {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString('es-SV', {
      dateStyle: 'short',
      timeStyle: 'short'
    });
  }

  formatMoney(value: number): string {
    return `$${value.toFixed(2)}`;
  }

  stats(all: { monto: number }[], filtered: { monto: number }[]): MoneyReportStats {
    const filtrado = filtered.reduce((sum, row) => sum + row.monto, 0);
    return {
      registros: all.length,
      coincidencias: filtered.length,
      total: all.reduce((sum, row) => sum + row.monto, 0),
      filtrado,
      promedio: filtered.length ? filtrado / filtered.length : 0
    };
  }

  etiquetaOrigen(origen: Ingreso['origen']): string {
    return origen === 'venta' ? 'Venta' : 'Manual';
  }

  etiquetaCategoria(categoria: Egreso['categoria']): string {
    const labels: Record<Egreso['categoria'], string> = {
      inventario: 'Inventario',
      operacion: 'Operación',
      marketing: 'Marketing',
      servicios: 'Servicios',
      otro: 'Otro'
    };
    return labels[categoria];
  }

  exportIngresosPdf(rows: Ingreso[], stats: MoneyReportStats, filtro: string): void {
    this.exportMoneyPdf({
      title: 'TechStore — Reporte de ingresos',
      filename: 'reporte-ingresos',
      filtro,
      stats,
      head: [['#', 'Fecha', 'Concepto', 'Origen', 'Referencia', 'Monto']],
      body: rows.map((row, i) => [
        String(i + 1),
        this.formatDate(row.fecha),
        row.concepto,
        this.etiquetaOrigen(row.origen),
        row.referencia ?? '—',
        this.formatMoney(row.monto)
      ]),
      color: [16, 185, 129]
    });
  }

  exportEgresosPdf(rows: Egreso[], stats: MoneyReportStats, filtro: string): void {
    this.exportMoneyPdf({
      title: 'TechStore — Reporte de egresos',
      filename: 'reporte-egresos',
      filtro,
      stats,
      head: [['#', 'Fecha', 'Concepto', 'Categoría', 'Monto']],
      body: rows.map((row, i) => [
        String(i + 1),
        this.formatDate(row.fecha),
        row.concepto,
        this.etiquetaCategoria(row.categoria),
        this.formatMoney(row.monto)
      ]),
      color: [244, 63, 94]
    });
  }

  private exportMoneyPdf(opts: {
    title: string;
    filename: string;
    filtro: string;
    stats: MoneyReportStats;
    head: string[][];
    body: string[][];
    color: [number, number, number];
  }): void {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const generatedAt = new Date().toLocaleString('es-SV', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(opts.title, 14, 18);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Generado: ${generatedAt}`, 14, 26);
    if (opts.filtro.trim()) {
      doc.text(`Filtro aplicado: "${opts.filtro.trim()}"`, 14, 32);
    }

    const kpiY = opts.filtro.trim() ? 40 : 34;
    doc.text(
      `Registros: ${opts.stats.registros}    |    En tabla: ${opts.stats.coincidencias}    |    Total: ${this.formatMoney(opts.stats.total)}    |    Filtrado: ${this.formatMoney(opts.stats.filtrado)}    |    Promedio: ${this.formatMoney(opts.stats.promedio)}`,
      14,
      kpiY
    );

    autoTable(doc, {
      startY: kpiY + 6,
      head: opts.head,
      body: opts.body,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: opts.color, textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      didDrawPage: (data) => {
        const page = doc.getNumberOfPages();
        doc.setFontSize(8);
        doc.setTextColor(120);
        doc.text(
          `Página ${page}`,
          data.settings.margin.left,
          doc.internal.pageSize.getHeight() - 8
        );
      }
    });

    const stamp = new Date().toISOString().slice(0, 10);
    doc.save(`${opts.filename}-${stamp}.pdf`);
  }
}

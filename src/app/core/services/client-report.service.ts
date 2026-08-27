import { Injectable } from '@angular/core';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Usuario } from '../models/product.model';

export interface ClientReportStats {
  total: number;
  coincidencias: number;
  dominiosUnicos: number;
  conTelefono: number;
}

@Injectable({
  providedIn: 'root'
})
export class ClientReportService {
  emailDomain(correo: string): string {
    const at = correo.lastIndexOf('@');
    return at >= 0 ? correo.slice(at + 1).toLowerCase() : '—';
  }

  stats(all: Usuario[], filtered: Usuario[]): ClientReportStats {
    const domains = new Set(
      all.map(u => this.emailDomain(u.correo)).filter(d => d !== '—')
    );
    return {
      total: all.length,
      coincidencias: filtered.length,
      dominiosUnicos: domains.size,
      conTelefono: all.filter(u => (u.telefono ?? '').trim().length >= 7).length
    };
  }

  formatDate(iso?: string): string {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString('es-SV', {
      dateStyle: 'short',
      timeStyle: 'short'
    });
  }

  exportPdf(clientes: Usuario[], stats: ClientReportStats, filtro: string): void {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const generatedAt = new Date().toLocaleString('es-SV', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('TechStore — Reporte de clientes', 14, 18);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Generado: ${generatedAt}`, 14, 26);
    if (filtro.trim()) {
      doc.text(`Filtro aplicado: "${filtro.trim()}"`, 14, 32);
    }

    const kpiY = filtro.trim() ? 40 : 34;
    doc.setFontSize(10);
    doc.text(
      `Total: ${stats.total}    |    En tabla: ${stats.coincidencias}    |    Dominios de correo: ${stats.dominiosUnicos}    |    Con teléfono: ${stats.conTelefono}`,
      14,
      kpiY
    );

    autoTable(doc, {
      startY: kpiY + 6,
      head: [['#', 'Nombre', 'Correo', 'Teléfono', 'Dominio', 'Registro']],
      body: clientes.map((u, i) => [
        String(i + 1),
        u.nombre,
        u.correo,
        u.telefono,
        this.emailDomain(u.correo),
        this.formatDate(u.createdAt)
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold' },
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
    doc.save(`reporte-clientes-${stamp}.pdf`);
  }
}

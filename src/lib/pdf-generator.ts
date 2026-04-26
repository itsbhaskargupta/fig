import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DispatchItem } from './db';

export function generateDispatchPDF(
  projectName: string,
  configName: string,
  batchQty: number,
  items: DispatchItem[]
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - 2 * margin;

  // Header
  doc.setFillColor(26, 35, 126); // Deep Navy Blue #1A237E
  doc.rect(0, 0, pageWidth, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('FUTURE INTERIOR GROUP', pageWidth / 2, 14, { align: 'center' });

  doc.setFontSize(13);
  doc.setFont('helvetica', 'normal');
  doc.text('UPVC DISPATCH LIST', pageWidth / 2, 24, { align: 'center' });

  // Project & Config Info
  doc.setTextColor(33, 33, 33); // Charcoal #212121
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Project:', margin, 44);
  doc.setFont('helvetica', 'normal');
  doc.text(projectName, margin + 22, 44);

  doc.setFont('helvetica', 'bold');
  doc.text('Window Type:', margin, 52);
  doc.setFont('helvetica', 'normal');
  doc.text(configName, margin + 30, 52);

  doc.setFont('helvetica', 'bold');
  doc.text('Batch Quantity:', margin + 100, 44);
  doc.setFont('helvetica', 'normal');
  doc.text(String(batchQty), margin + 133, 44);

  const today = new Date();
  const dateStr = today.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  doc.setFont('helvetica', 'bold');
  doc.text('Date:', margin + 100, 52);
  doc.setFont('helvetica', 'normal');
  doc.text(dateStr, margin + 118, 52);

  // Table
  autoTable(doc, {
    startY: 62,
    margin: { left: margin, right: margin },
    head: [['S.No.', 'Hardware Item', 'Qty Required', 'Unit', 'Storekeeper Check']],
    body: items.map(item => [
      String(item.sno),
      item.hardwareName,
      String(item.totalRequired),
      item.unit,
      '[  ]',
    ]),
    theme: 'grid',
    headStyles: {
      fillColor: [26, 35, 126],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 10,
      halign: 'center',
      cellPadding: 3,
    },
    bodyStyles: {
      fontSize: 9.5,
      textColor: [33, 33, 33],
      cellPadding: 2.5,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14 },
      1: { cellWidth: 'auto' },
      2: { halign: 'center', cellWidth: 28 },
      3: { halign: 'center', cellWidth: 24 },
      4: { halign: 'center', cellWidth: 32 },
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245],
    },
    styles: {
      lineColor: [200, 200, 200],
      lineWidth: 0.3,
    },
  });

  // Footer - Signature lines
  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 200;
  const signatureY = Math.max(finalY + 25, 220);

  doc.setDrawColor(33, 33, 33);
  doc.setLineWidth(0.4);

  // Left signature - Issued By
  const leftX = margin;
  doc.line(leftX, signatureY, leftX + 60, signatureY);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Issued By (Store)', leftX, signatureY + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(117, 117, 117); // Medium Gray
  doc.text('Name: _______________________', leftX, signatureY + 14);
  doc.text('Date: ________________________', leftX, signatureY + 21);

  // Right signature - Received By
  const rightX = pageWidth - margin - 60;
  doc.setDrawColor(33, 33, 33);
  doc.line(rightX, signatureY, rightX + 60, signatureY);
  doc.setTextColor(33, 33, 33);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Received By (Floor)', rightX, signatureY + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(117, 117, 117);
  doc.text('Name: _______________________', rightX, signatureY + 14);
  doc.text('Date: ________________________', rightX, signatureY + 21);

  // Bottom branding
  doc.setFontSize(7);
  doc.setTextColor(117, 117, 117);
  doc.text('Future Interior Group - UPVC Division | Auto-generated Dispatch Document', pageWidth / 2, 285, { align: 'center' });

  return doc;
}

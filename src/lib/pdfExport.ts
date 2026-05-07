import { jsPDF } from "jspdf";

export function downloadTextAsPdf(filename: string, text: string) {
  const doc = new jsPDF({
    unit: "pt",
    format: "a4"
  });

  const margin = 48;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxWidth = pageWidth - margin * 2;

  doc.setFont("times", "normal");
  doc.setFontSize(11);

  const lines = doc.splitTextToSize(text, maxWidth);

  let y = margin;
  const lineHeight = 16;

  for (const line of lines) {
    if (y + lineHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
    doc.text(String(line), margin, y);
    y += lineHeight;
  }

  doc.save(filename);
}


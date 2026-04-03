import jsPDF from "jspdf";
import { Brouillon } from "./types";
import { AppSettings } from "./settings";

export function generateRapportPDF(
  brouillon: Brouillon,
  settings: AppSettings,
  totalHT: number,
  totalTTC: number
): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  // Header
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(settings.entrepriseNom, pageWidth / 2, y, { align: "center" });
  y += 8;

  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text("Rapport d'intervention", pageWidth / 2, y, { align: "center" });
  y += 12;

  // Line
  doc.setDrawColor(30, 58, 95);
  doc.setLineWidth(0.5);
  doc.line(20, y, pageWidth - 20, y);
  y += 10;

  // Info block
  doc.setFontSize(10);

  function addRow(label: string, value: string) {
    doc.setFont("helvetica", "bold");
    doc.text(label, 20, y);
    doc.setFont("helvetica", "normal");
    doc.text(value, 70, y);
    y += 6;
  }

  addRow("Date :", brouillon.date);
  addRow("Client :", brouillon.clientNom);
  if (brouillon.reference) addRow("Référence :", brouillon.reference);
  addRow("Règlement :", brouillon.modeReglement);
  if (brouillon.urgence) addRow("Urgence :", "Oui");
  y += 5;

  // Prestations table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Prestations", 20, y);
  y += 7;

  // Table header
  doc.setFontSize(9);
  doc.setFillColor(30, 58, 95);
  doc.rect(20, y - 4, pageWidth - 40, 7, "F");
  doc.setTextColor(255, 255, 255);
  doc.text("Désignation", 22, y);
  doc.text("Qté", 110, y);
  doc.text("P.U. HT", 130, y);
  doc.text("Total HT", 160, y);
  doc.setTextColor(0, 0, 0);
  y += 7;

  // Table rows
  doc.setFont("helvetica", "normal");
  brouillon.lignes.forEach((l) => {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.text(l.libelle.substring(0, 50), 22, y);
    doc.text(l.quantite.toString(), 110, y);
    doc.text(l.prixUnitaire.toFixed(2) + "€", 130, y);
    doc.text((l.quantite * l.prixUnitaire).toFixed(2) + "€", 160, y);
    y += 6;
  });

  y += 3;
  doc.line(20, y, pageWidth - 20, y);
  y += 7;

  // Totals
  doc.setFont("helvetica", "bold");
  doc.text("Total HT :", 130, y);
  doc.text(totalHT.toFixed(2) + "€", 160, y);
  y += 6;
  doc.text("TVA :", 130, y);
  doc.text((totalTTC - totalHT).toFixed(2) + "€", 160, y);
  y += 6;
  doc.setFontSize(12);
  doc.text("Total TTC :", 130, y);
  doc.text(totalTTC.toFixed(2) + "€", 160, y);
  y += 15;

  // Commentaire
  if (brouillon.commentaire) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("Commentaire :", 20, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    const lines = doc.splitTextToSize(brouillon.commentaire, pageWidth - 40);
    doc.text(lines, 20, y);
    y += lines.length * 5 + 10;
  }

  // Signature
  if (brouillon.signature) {
    if (y > 220) {
      doc.addPage();
      y = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Signature du client :", 20, y);
    y += 5;
    try {
      doc.addImage(
        `data:image/png;base64,${brouillon.signature}`,
        "PNG",
        20,
        y,
        60,
        30
      );
    } catch {
      // Ignore image errors
    }
    y += 35;
  }

  // Footer
  const footerY = doc.internal.pageSize.getHeight() - 15;
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(128, 128, 128);
  const footerParts = [settings.entrepriseNom];
  if (settings.entrepriseSiret) footerParts.push("SIRET: " + settings.entrepriseSiret);
  if (settings.entrepriseTel) footerParts.push(settings.entrepriseTel);
  doc.text(footerParts.join(" | "), pageWidth / 2, footerY, {
    align: "center",
  });

  return doc;
}

export function pdfToBase64(doc: jsPDF): string {
  const arrayBuffer = doc.output("arraybuffer");
  const bytes = new Uint8Array(arrayBuffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

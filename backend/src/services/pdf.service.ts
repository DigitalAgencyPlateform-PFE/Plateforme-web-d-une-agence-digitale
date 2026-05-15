import PDFDocument from "pdfkit";
import { PassThrough } from "stream";

// ─── Interface complète (compatible avec quotes.ts) ───────────────────────────
export interface QuoteData {
  id: number;
  full_name: string;
  email: string;
  phone?: string;
  company?: string;
  services: {
    title: string;
    price: number;
    details: { question: string; answer: string }[];
  }[];
  total: number;
  budget?: number;
  deadline?: string;
  message?: string;
  date: Date;
}

// ─── Palette Nova Digital (moderne & cohérente) ───────────────────────────────
const ORANGE      = "#FF6B35"; // Accent principal
const ORANGE_SOFT = "#FFF0EB"; // Fond doux orangé
const DARK        = "#0F172A"; // Texte principal (presque noir bleuté)
const DARK_MED    = "#1E293B"; // Titres de section
const SLATE       = "#475569"; // Texte secondaire
const SLATE_LIGHT = "#94A3B8"; // Labels, légendes
const WHITE       = "#FFFFFF";
const BG_PAGE     = "#F8FAFC"; // Fond de page très léger
const BG_CARD     = "#FFFFFF"; // Fond des blocs
const BORDER      = "#E2E8F0"; // Bordures fines
const STRIPE_ODD  = "#F8FAFC"; // Alternance ligne service impaire
const STRIPE_EVEN = "#FFFFFF"; // Alternance ligne service paire
const SUCCESS_BG  = "#0F172A"; // Fond bloc total

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Dessine un rectangle avec coins arrondis (simulé via clipPath). */
function roundedRect(
  doc: PDFKit.PDFDocument,
  x: number, y: number,
  w: number, h: number,
  r: number,
  fill: string
) {
  doc
    .save()
    .roundedRect(x, y, w, h, r)
    .fill(fill)
    .restore();
}

/** Dessine un badge "pill" de couleur avec du texte centré. */
function pill(
  doc: PDFKit.PDFDocument,
  text: string,
  x: number, y: number,
  bgColor: string,
  textColor: string,
  fontSize = 8
) {
  const padH = 10, padV = 4;
  doc.fontSize(fontSize).font("Helvetica-Bold");
  const textW = doc.widthOfString(text);
  const pillW = textW + padH * 2;
  const pillH = fontSize + padV * 2;
  roundedRect(doc, x, y, pillW, pillH, pillH / 2, bgColor);
  doc
    .fillColor(textColor)
    .text(text, x + padH, y + padV, { lineBreak: false });
  return pillW;
}

// ─── Générateur principal ─────────────────────────────────────────────────────
export function generateQuotePdf(data: QuoteData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 0,          // On gère les marges manuellement
      bufferPages: true,
    });

    const stream = new PassThrough();
    const chunks: Buffer[] = [];
    stream.on("data",  (c) => chunks.push(c));
    stream.on("end",   ()  => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
    doc.pipe(stream);

    const PW = doc.page.width;   // 595.28
    const PH = doc.page.height;  // 841.89
    const ML = 48;               // marge gauche
    const MR = 48;               // marge droite
    const CW = PW - ML - MR;     // largeur utile

    // ════════════════════════════════════════════════
    // BLOC EN-TÊTE — fond sombre avec accent orange
    // ════════════════════════════════════════════════
    const headerH = 130;

    // Fond principal header
    doc.rect(0, 0, PW, headerH).fill(DARK);

    // Bande décorative orange gauche (fine ligne verticale)
    doc.rect(0, 0, 4, headerH).fill(ORANGE);

    // Motif décoratif — cercles discrets en haut à droite
    doc.save().opacity(0.06);
    doc.circle(PW - 30, -20, 80).fill(WHITE);
    doc.circle(PW - 80, 40, 50).fill(WHITE);
    doc.restore();

    // Nom de l'agence
    doc
      .fillColor(WHITE)
      .fontSize(22)
      .font("Helvetica-Bold")
      .text("NOVA", ML, 34, { continued: true })
      .fillColor(ORANGE)
      .text(" DIGITAL");

    // Sous-titre agence
    doc
      .fillColor(SLATE_LIGHT)
      .fontSize(9)
      .font("Helvetica")
      .text("Agence Digitale & Solutions Web", ML, 62, { characterSpacing: 0.3 });

    // Séparateur vertical subtil
    doc
      .save()
      .opacity(0.25)
      .moveTo(ML + 210, 38)
      .lineTo(ML + 210, 90)
      .strokeColor(WHITE)
      .lineWidth(1)
      .stroke()
      .restore();

    // Numéro de devis
    const quoteNum = `DEVIS #${data.id.toString().padStart(5, "0")}`;
    doc
      .fillColor(ORANGE)
      .fontSize(16)
      .font("Helvetica-Bold")
      .text(quoteNum, ML, 34, { align: "right", width: CW });

    // Date d'émission
    doc
      .fillColor(SLATE_LIGHT)
      .fontSize(9)
      .font("Helvetica")
      .text(
        `Émis le ${data.date.toLocaleDateString("fr-FR", {
          day: "2-digit", month: "long", year: "numeric",
        })}`,
        ML, 58,
        { align: "right", width: CW }
      );

    // Badge "Valide 30 jours"
    doc.fontSize(8).font("Helvetica-Bold");
    const badgeText = "✓  Valide 30 jours";
    const badgeW = doc.widthOfString(badgeText) + 20;
    const badgeX = PW - MR - badgeW;
    roundedRect(doc, badgeX, 74, badgeW, 20, 10, ORANGE);
    doc.fillColor(WHITE).text(badgeText, badgeX + 10, 79, { lineBreak: false });

    // ════════════════════════════════════════════════
    // CONTENU — fond très légèrement grisé
    // ════════════════════════════════════════════════
    doc.rect(0, headerH, PW, PH - headerH).fill(BG_PAGE);

    let y = headerH + 28;

    // ── SECTION INFORMATIONS CLIENT ──────────────────
    // Titre de section
    doc
      .fillColor(SLATE_LIGHT)
      .fontSize(8)
      .font("Helvetica-Bold")
      .text("INFORMATIONS CLIENT", ML, y, { characterSpacing: 1.8 });

    y += 16;

    // Carte client
    const cardClientH = 90;
    roundedRect(doc, ML, y, CW, cardClientH, 8, BG_CARD);

    // Bordure gauche orange
    doc.rect(ML, y + 8, 3, cardClientH - 16).fill(ORANGE);

    // Colonne gauche — infos contact
    const colLeft = ML + 18;
    const colRight = ML + CW / 2 + 10;
    let yL = y + 14;

    doc
      .fillColor(DARK)
      .fontSize(13)
      .font("Helvetica-Bold")
      .text(data.full_name, colLeft, yL);
    yL += 18;

    if (data.company) {
      doc
        .fillColor(ORANGE)
        .fontSize(9)
        .font("Helvetica-Bold")
        .text(data.company.toUpperCase(), colLeft, yL, { characterSpacing: 0.5 });
      yL += 14;
    }

    doc
      .fillColor(SLATE)
      .fontSize(9.5)
      .font("Helvetica")
      .text(`✉  ${data.email}`, colLeft, yL);
    yL += 13;

    if (data.phone) {
      doc
        .fillColor(SLATE)
        .fontSize(9.5)
        .font("Helvetica")
        .text(`✆  ${data.phone}`, colLeft, yL);
    }

    // Colonne droite — budget & délai
    let yR = y + 14;

    if (data.budget) {
      doc
        .fillColor(SLATE_LIGHT)
        .fontSize(7.5)
        .font("Helvetica-Bold")
        .text("BUDGET CLIENT", colRight, yR, { characterSpacing: 1.2 });
      yR += 13;
      doc
        .fillColor(DARK)
        .fontSize(13)
        .font("Helvetica-Bold")
        .text(`${data.budget.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} TND`, colRight, yR);
      yR += 22;
    }

    if (data.deadline) {
      doc
        .fillColor(SLATE_LIGHT)
        .fontSize(7.5)
        .font("Helvetica-Bold")
        .text("DÉLAI SOUHAITÉ", colRight, yR, { characterSpacing: 1.2 });
      yR += 13;
      doc
        .fillColor(DARK)
        .fontSize(11)
        .font("Helvetica-Bold")
        .text(data.deadline, colRight, yR);
    }

    y += cardClientH + 28;

    // ── SECTION PRESTATIONS ──────────────────────────
    doc
      .fillColor(SLATE_LIGHT)
      .fontSize(8)
      .font("Helvetica-Bold")
      .text("PRESTATIONS", ML, y, { characterSpacing: 1.8 });

    y += 16;

    // En-tête du tableau
    const COL_DESC_W  = CW * 0.62;
    const COL_PRICE_W = CW * 0.38;

    roundedRect(doc, ML, y, CW, 28, 6, DARK_MED);
    doc
      .fillColor(WHITE)
      .fontSize(8.5)
      .font("Helvetica-Bold")
      .text("DESCRIPTION DU SERVICE", ML + 14, y + 9, { characterSpacing: 0.8 });
    doc
      .fillColor(ORANGE)
      .fontSize(8.5)
      .font("Helvetica-Bold")
      .text("MONTANT HT", ML + COL_DESC_W, y + 9, {
        width: COL_PRICE_W - 14,
        align: "right",
        characterSpacing: 0.8,
      });

    y += 28;

    // Lignes de service
    data.services.forEach((service, idx) => {
      // Estimation hauteur du bloc
      const detailsH = service.details.length > 0
        ? service.details.length * 15 + 8
        : 0;
      const rowH = 36 + detailsH;

      if (y + rowH > PH - 160) {
        doc.addPage();
        // Re-dessiner le fond page
        doc.rect(0, 0, PW, PH).fill(BG_PAGE);
        y = 48;
      }

      const bgRow = idx % 2 === 0 ? STRIPE_ODD : STRIPE_EVEN;

      // Fond de la ligne
      doc.rect(ML, y, CW, rowH).fill(bgRow);

      // Ligne de séparation subtile
      if (idx > 0) {
        doc
          .save()
          .opacity(0.5)
          .moveTo(ML + 14, y)
          .lineTo(ML + CW - 14, y)
          .strokeColor(BORDER)
          .lineWidth(0.5)
          .stroke()
          .restore();
      }

      // Numéro de ligne (badge petit)
      const numSize = 16;
      roundedRect(doc, ML + 10, y + 10, numSize, numSize, 3, ORANGE_SOFT);
      doc
        .fillColor(ORANGE)
        .fontSize(7.5)
        .font("Helvetica-Bold")
        .text(`${idx + 1}`, ML + 10, y + 13, { width: numSize, align: "center", lineBreak: false });

      // Titre du service
      doc
        .fillColor(DARK)
        .fontSize(10.5)
        .font("Helvetica-Bold")
        .text(service.title, ML + 34, y + 11, { width: COL_DESC_W - 38, lineBreak: false });

      // Prix
      doc
        .fillColor(DARK)
        .fontSize(11)
        .font("Helvetica-Bold")
        .text(
          `${service.price.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} TND`,
          ML + COL_DESC_W,
          y + 11,
          { width: COL_PRICE_W - 14, align: "right", lineBreak: false }
        );

      y += 32;

      // Détails / réponses
      if (service.details && service.details.length > 0) {
        service.details.forEach((detail) => {
          doc
            .fillColor(SLATE_LIGHT)
            .fontSize(8.5)
            .font("Helvetica")
            .text(`${detail.question} :`, ML + 34, y, {
              continued: true,
              width: COL_DESC_W - 38,
            })
            .fillColor(SLATE)
            .font("Helvetica-Bold")
            .text(` ${detail.answer}`, { width: COL_DESC_W - 38 });
          y += 15;
        });
        y += 4;
      }
    });

    // Contour arrondi autour du tableau entier (via tracé stroke)
    // On dessine juste une ombre légère en bas du tableau
    doc
      .save()
      .opacity(0.08)
      .rect(ML, headerH + 44, CW, y - (headerH + 44))
      .fill("#000000")
      .restore();

    y += 16;

    // ── BLOC TOTAL ───────────────────────────────────
    if (y > PH - 120) {
      doc.addPage();
      doc.rect(0, 0, PW, PH).fill(BG_PAGE);
      y = 48;
    }

    const totalH = 54;
    roundedRect(doc, ML, y, CW, totalH, 8, SUCCESS_BG);

    // Accent orange à droite
    doc.roundedRect(ML + CW - 120, y, 120, totalH, 8).fill(ORANGE);
    // Correction coin gauche du rectangle orange (pour qu'il soit plat à gauche)
    doc.rect(ML + CW - 120, y, 8, totalH).fill(ORANGE);

    doc
      .fillColor(WHITE)
      .fontSize(10)
      .font("Helvetica-Bold")
      .text("TOTAL ESTIMÉ HT", ML + 18, y + 13, { characterSpacing: 0.8 });

    doc
      .fillColor(SLATE_LIGHT)
      .fontSize(8)
      .font("Helvetica")
      .text(`${data.services.length} prestation${data.services.length > 1 ? "s" : ""}`, ML + 18, y + 30);

    doc
      .fillColor(WHITE)
      .fontSize(17)
      .font("Helvetica-Bold")
      .text(
        `${data.total.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} TND`,
        ML + CW - 116,
        y + 15,
        { width: 108, align: "center", lineBreak: false }
      );

    y += totalH + 28;

    // ── SECTION NOTES / MESSAGE ───────────────────────
    if (data.message) {
      if (y > PH - 160) {
        doc.addPage();
        doc.rect(0, 0, PW, PH).fill(BG_PAGE);
        y = 48;
      }

      doc
        .fillColor(SLATE_LIGHT)
        .fontSize(8)
        .font("Helvetica-Bold")
        .text("NOTES & REMARQUES", ML, y, { characterSpacing: 1.8 });

      y += 16;

      const msgH = doc.heightOfString(data.message, { width: CW - 32 }) + 28;
      roundedRect(doc, ML, y, CW, msgH, 8, BG_CARD);

      // Accent latéral
      doc.rect(ML, y + 10, 3, msgH - 20).fill(SLATE_LIGHT);

      doc
        .fillColor(SLATE)
        .fontSize(9.5)
        .font("Helvetica")
        .text(data.message, ML + 18, y + 14, { width: CW - 32 });

      y += msgH + 24;
    }

    // ════════════════════════════════════════════════
    // PIED DE PAGE — sur toutes les pages
    // ════════════════════════════════════════════════
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(range.start + i);

      const totalPages = range.count;
      const fY = PH - 52;

      // Ligne séparatrice pied de page
      doc
        .save()
        .opacity(0.15)
        .moveTo(ML, fY)
        .lineTo(PW - MR, fY)
        .strokeColor(DARK)
        .lineWidth(1)
        .stroke()
        .restore();

      // Texte légal gauche
      doc
        .fillColor(SLATE_LIGHT)
        .fontSize(7.5)
        .font("Helvetica")
        .text(
          "Ce devis est valable 30 jours à compter de sa date d'émission. Merci de votre confiance.",
          ML, fY + 10,
          { width: CW * 0.65 }
        );

      // Coordonnées agence droite
      doc
        .fillColor(ORANGE)
        .fontSize(8)
        .font("Helvetica-Bold")
        .text(
          "www.novadigital.tn",
          ML + CW * 0.65,
          fY + 8,
          { width: CW * 0.35, align: "right" }
        );
      doc
        .fillColor(SLATE_LIGHT)
        .fontSize(7.5)
        .font("Helvetica")
        .text(
          "contact@novadigital.tn",
          ML + CW * 0.65,
          fY + 20,
          { width: CW * 0.35, align: "right" }
        );

      // Numéro de page
      if (totalPages > 1) {
        doc
          .fillColor(SLATE_LIGHT)
          .fontSize(7)
          .font("Helvetica")
          .text(
            `Page ${i + 1} / ${totalPages}`,
            0, fY + 10,
            { width: PW, align: "center" }
          );
      }
    }

    doc.end();
  });
}
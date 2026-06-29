import { jsPDF } from 'jspdf';
import { DigitalNote } from '../types';

interface TextSegment {
  text: string;
  bold: boolean;
  italic: boolean;
  code: boolean;
}

// Simple parser for markdown inline bold, italic, and code styles
function parseInlineStyles(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let currentText = text;
  let index = 0;

  while (currentText.length > 0 && index < 1000) { // Safety bound
    const boldMatch = currentText.match(/^\*\*(.*?)\*\*/);
    const italicMatch = currentText.match(/^\*(.*?)\*/);
    const codeMatch = currentText.match(/^`(.*?)`/);

    if (boldMatch) {
      segments.push({ text: boldMatch[1], bold: true, italic: false, code: false });
      currentText = currentText.substring(boldMatch[0].length);
    } else if (italicMatch) {
      segments.push({ text: italicMatch[1], bold: false, italic: true, code: false });
      currentText = currentText.substring(italicMatch[0].length);
    } else if (codeMatch) {
      segments.push({ text: codeMatch[1], bold: false, italic: false, code: true });
      currentText = currentText.substring(codeMatch[0].length);
    } else {
      const nextSpecial = currentText.search(/[\*`]/);
      if (nextSpecial === -1) {
        segments.push({ text: currentText, bold: false, italic: false, code: false });
        break;
      } else {
        segments.push({ text: currentText.substring(0, nextSpecial), bold: false, italic: false, code: false });
        currentText = currentText.substring(nextSpecial);
      }
    }
    index++;
  }
  return segments;
}

// Wrap parsed text segments to fit within the specified maxWidth
function wrapSegments(segments: TextSegment[], maxWidth: number, doc: jsPDF): TextSegment[][] {
  const lines: TextSegment[][] = [];
  let currentLine: TextSegment[] = [];
  let currentWidth = 0;

  for (const segment of segments) {
    const style = segment.bold && segment.italic ? 'bolditalic' : segment.bold ? 'bold' : segment.italic ? 'italic' : 'normal';
    const font = segment.code ? 'courier' : 'helvetica';
    doc.setFont(font, style);

    // Split segment into words and preserve whitespace
    const words = segment.text.split(/(\s+)/);

    for (const word of words) {
      if (!word) continue;
      const wordWidth = doc.getTextWidth(word);

      if (currentWidth + wordWidth > maxWidth && word.trim() !== '') {
        if (currentLine.length > 0) {
          lines.push(currentLine);
        }
        currentLine = [];
        currentWidth = 0;

        if (word.trim() === '') continue; // Skip leading whitespace on wrapping
      }

      const lastSeg = currentLine[currentLine.length - 1];
      if (lastSeg && lastSeg.bold === segment.bold && lastSeg.italic === segment.italic && lastSeg.code === segment.code) {
        lastSeg.text += word;
      } else {
        currentLine.push({
          text: word,
          bold: segment.bold,
          italic: segment.italic,
          code: segment.code
        });
      }
      currentWidth += wordWidth;
    }
  }

  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  return lines;
}

export function exportNoteToPdf(note: DigitalNote, authorName: string) {
  const doc = new jsPDF('p', 'pt', 'a4');

  const pageWidth = doc.internal.pageSize.getWidth(); // 595.28
  const pageHeight = doc.internal.pageSize.getHeight(); // 841.89

  const leftMargin = 54;
  const rightMargin = 54;
  const topMargin = 54;
  const bottomMargin = 54;
  const contentWidth = pageWidth - leftMargin - rightMargin; // 487.28

  let y = topMargin;

  // Helper to ensure vertical space and add pages
  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - bottomMargin) {
      doc.addPage();
      y = topMargin;
      return true;
    }
    return false;
  };

  // 1. Draw Title Card & Document Info
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(17, 24, 39); // deep dark slate

  const titleLines = doc.splitTextToSize(note.title || "Untitled Note", contentWidth);
  for (const line of titleLines) {
    ensureSpace(28);
    doc.text(line, leftMargin, y);
    y += 28;
  }

  y += 6;

  // Document metadata info line
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128); // muted slate gray

  const notebookStr = `Notebook: ${note.notebook || 'General'}`;
  const authorStr = `Author: ${authorName || 'Syllabus Champion'}`;
  const dateStr = `Saved: ${new Date(note.lastSaved).toLocaleDateString()}`;

  ensureSpace(14);
  doc.text(notebookStr, leftMargin, y);
  doc.text(authorStr, leftMargin + 150, y);
  doc.text(dateStr, pageWidth - rightMargin, y, { align: 'right' });

  y += 12;

  // Divider line
  ensureSpace(10);
  doc.setDrawColor(79, 70, 229); // brand color (indigo)
  doc.setLineWidth(1.5);
  doc.line(leftMargin, y, pageWidth - rightMargin, y);

  y += 24; // start body rendering

  // Helper functions for blocks
  const drawHeading = (text: string, fontSize: number, before: number, after: number) => {
    ensureSpace(before + fontSize + after);
    y += before;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize);
    doc.setTextColor(17, 24, 39);

    const segments = parseInlineStyles(text);
    const wrappedLines = wrapSegments(segments, contentWidth, doc);

    for (const wrappedLine of wrappedLines) {
      ensureSpace(fontSize + 4);
      let x = leftMargin;
      for (const seg of wrappedLine) {
        const style = seg.bold && seg.italic ? 'bolditalic' : seg.bold ? 'bold' : seg.italic ? 'italic' : 'normal';
        doc.setFont('helvetica', style);
        doc.text(seg.text, x, y);
        x += doc.getTextWidth(seg.text);
      }
      y += fontSize + 4;
    }
    y += after - (fontSize + 4);
  };

  const drawParagraph = (text: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(55, 65, 81);

    const segments = parseInlineStyles(text);
    const wrappedLines = wrapSegments(segments, contentWidth, doc);

    for (const wrappedLine of wrappedLines) {
      ensureSpace(14);
      let x = leftMargin;
      for (const seg of wrappedLine) {
        const style = seg.bold && seg.italic ? 'bolditalic' : seg.bold ? 'bold' : seg.italic ? 'italic' : 'normal';
        const font = seg.code ? 'courier' : 'helvetica';
        doc.setFont(font, style);
        doc.setFontSize(seg.code ? 9 : 10);
        doc.text(seg.text, x, y);
        x += doc.getTextWidth(seg.text);
      }
      y += 14;
    }
    y += 4; // Spacing after paragraph
  };

  const drawBulletItem = (text: string) => {
    const indent = 15;
    ensureSpace(14);

    // Draw solid indigo bullet dot
    doc.setFillColor(79, 70, 229);
    doc.circle(leftMargin + 5, y - 3.5, 2, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(55, 65, 81);

    const segments = parseInlineStyles(text);
    const wrappedLines = wrapSegments(segments, contentWidth - indent, doc);

    for (const wrappedLine of wrappedLines) {
      ensureSpace(14);
      let x = leftMargin + indent;
      for (const seg of wrappedLine) {
        const style = seg.bold && seg.italic ? 'bolditalic' : seg.bold ? 'bold' : seg.italic ? 'italic' : 'normal';
        const font = seg.code ? 'courier' : 'helvetica';
        doc.setFont(font, style);
        doc.setFontSize(seg.code ? 9 : 10);
        doc.text(seg.text, x, y);
        x += doc.getTextWidth(seg.text);
      }
      y += 14;
    }
    y += 2;
  };

  const drawCheckbox = (text: string, checked: boolean) => {
    const indent = 18;
    ensureSpace(14);

    // Draw grey checkbox border box
    doc.setDrawColor(156, 163, 175);
    doc.setLineWidth(0.75);
    doc.rect(leftMargin + 2, y - 8, 8, 8);

    if (checked) {
      doc.setDrawColor(16, 185, 129); // emerald green
      doc.setLineWidth(1);
      // Clean hand-drawn style checkmark lines
      doc.line(leftMargin + 3.5, y - 4.5, leftMargin + 5.5, y - 2);
      doc.line(leftMargin + 5.5, y - 2, leftMargin + 8.5, y - 6.5);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(checked ? 120 : 55, checked ? 120 : 65, checked ? 120 : 81);

    const segments = parseInlineStyles(text);
    const wrappedLines = wrapSegments(segments, contentWidth - indent, doc);

    for (const wrappedLine of wrappedLines) {
      ensureSpace(14);
      let x = leftMargin + indent;
      for (const seg of wrappedLine) {
        const style = seg.bold && seg.italic ? 'bolditalic' : seg.bold ? 'bold' : seg.italic ? 'italic' : 'normal';
        const font = seg.code ? 'courier' : 'helvetica';
        doc.setFont(font, style);
        doc.setFontSize(seg.code ? 9 : 10);
        doc.text(seg.text, x, y);
        x += doc.getTextWidth(seg.text);
      }
      y += 14;
    }
    y += 2;
  };

  const drawBlockquote = (text: string) => {
    const indent = 15;
    ensureSpace(14);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(107, 114, 128);

    const segments = parseInlineStyles(text);
    const wrappedLines = wrapSegments(segments, contentWidth - indent, doc);

    const startY = y - 9;

    for (const wrappedLine of wrappedLines) {
      ensureSpace(14);
      let x = leftMargin + indent;
      for (const seg of wrappedLine) {
        const style = seg.bold ? 'bolditalic' : 'italic';
        doc.setFont('helvetica', style);
        doc.text(seg.text, x, y);
        x += doc.getTextWidth(seg.text);
      }
      y += 14;
    }

    const endY = y - 6;

    // Left border indicator bar
    doc.setDrawColor(79, 70, 229); // brand indigo
    doc.setLineWidth(2);
    doc.line(leftMargin + 2, startY, leftMargin + 2, endY);

    y += 4;
  };

  const drawCodeBlock = (codeLines: string[]) => {
    ensureSpace(15);
    y += 4;

    doc.setFont('courier', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(31, 41, 55);

    const linesToDraw: string[] = [];
    for (const line of codeLines) {
      const wrapped = doc.splitTextToSize(line, contentWidth - 20);
      linesToDraw.push(...wrapped);
    }

    const codeBlockHeight = (linesToDraw.length * 12) + 12;
    ensureSpace(codeBlockHeight);

    // Light grey box background
    doc.setFillColor(243, 244, 246);
    doc.rect(leftMargin, y - 8, contentWidth, codeBlockHeight, 'F');

    // Muted grey left border accent bar
    doc.setFillColor(156, 163, 175);
    doc.rect(leftMargin, y - 8, 2, codeBlockHeight, 'F');

    y += 4; // code cell top spacing

    for (const line of linesToDraw) {
      ensureSpace(12);
      doc.text(line, leftMargin + 10, y);
      y += 12;
    }

    y += 8;
  };

  const drawHorizontalRule = () => {
    ensureSpace(15);
    y += 5;
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.5);
    doc.line(leftMargin, y, pageWidth - rightMargin, y);
    y += 10;
  };

  // 2. Parse Markdown-Style Lines sequentially
  const content = note.content || '';
  const lines = content.split('\n');
  let inCodeBlock = false;
  let codeLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        drawCodeBlock(codeLines);
        codeLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    if (line.trim() === '---' || line.trim() === '***') {
      drawHorizontalRule();
      continue;
    }

    if (line.startsWith('# ')) {
      drawHeading(line.substring(2), 18, 16, 8);
      continue;
    }
    if (line.startsWith('## ')) {
      drawHeading(line.substring(3), 14, 14, 6);
      continue;
    }
    if (line.startsWith('### ')) {
      drawHeading(line.substring(4), 11, 12, 4);
      continue;
    }

    if (line.startsWith('> ')) {
      drawBlockquote(line.substring(2));
      continue;
    }

    const checkedMatch = line.match(/^-\s+\[(x|X)\]\s+(.*)/);
    const uncheckedMatch = line.match(/^-\s+\[\s*\]\s+(.*)/);
    if (checkedMatch) {
      drawCheckbox(checkedMatch[2], true);
      continue;
    }
    if (uncheckedMatch) {
      drawCheckbox(uncheckedMatch[1], false);
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      drawBulletItem(line.substring(2));
      continue;
    }

    if (line.trim() === '') {
      y += 8;
    } else {
      drawParagraph(line);
    }
  }

  // 3. Add Page Headers and Footers with dynamic totalPages computation
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Header Text
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    doc.text("MOMENTUM ACADEMIC STUDY NOTES", leftMargin, topMargin - 24);
    doc.text((note.notebook || "GENERAL").toUpperCase(), pageWidth - rightMargin, topMargin - 24, { align: 'right' });

    // Thin grey border separator line
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.5);
    doc.line(leftMargin, topMargin - 16, pageWidth - rightMargin, topMargin - 16);

    // Footer divider line
    doc.line(leftMargin, pageHeight - bottomMargin + 12, pageWidth - rightMargin, pageHeight - bottomMargin + 12);

    // Footer Text & Page numbering
    doc.text(`Exported via Momentum AI`, leftMargin, pageHeight - bottomMargin + 24);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - rightMargin, pageHeight - bottomMargin + 24, { align: 'right' });
  }

  // 4. Save file download
  const safeTitle = (note.title || 'untitled_note')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/(^_+|_+$)/g, '');

  doc.save(`${safeTitle || 'note'}.pdf`);
}

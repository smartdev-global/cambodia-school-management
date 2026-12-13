/**
 * Official Bilingual Khmer/English PDF 1.4 generator matching the school's PDF Receipt/Invoice form.
 * Supports A4 (210x297mm), A5 (148x210mm), and Custom (W x H mm).
 */

export const PAPER_SIZES = {
  A4: { label: 'A4 (210 × 297 mm)', wMm: 210, hMm: 297 },
  A5: { label: 'A5 (148 × 210 mm)', wMm: 148, hMm: 210 },
};

const MM_TO_PT = 72 / 25.4;

function loadImage(url) {
  return new Promise((resolve) => {
    if (!url) { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function buildPdfFromJpeg(jpegBytes, imgW, imgH, pageWMm, pageHMm) {
  const ptW = pageWMm * MM_TO_PT;
  const ptH = pageHMm * MM_TO_PT;
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let len = 0;

  const push = (data) => {
    const u8 = typeof data === 'string' ? enc.encode(data) : data;
    chunks.push(u8);
    len += u8.length;
  };

  push('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');
  offsets.push(len);
  push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  offsets.push(len);
  push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  offsets.push(len);
  push(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW.toFixed(2)} ${ptH.toFixed(2)}] ` +
      '/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n'
  );
  offsets.push(len);
  push(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  push(jpegBytes);
  push('\nendstream\nendobj\n');
  const content = `q\n${ptW.toFixed(2)} 0 0 ${ptH.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets.push(len);
  push(`5 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

  const xrefPos = len;
  push(`xref\n0 ${offsets.length}\n`);
  push('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i += 1) {
    push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const merged = new Uint8Array(len);
  let pos = 0;
  for (const c of chunks) {
    merged.set(c, pos);
    pos += c.length;
  }
  return new Blob([merged], { type: 'application/pdf' });
}

function fmtMoney(v) {
  const n = Number(v) || 0;
  return `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function cleanAddress(addr = '') {
  return String(addr || '')
    .replace(/,\s*\d{5,6}\s*,\s*(Cambodia|ព្រះរាជាណាចក្រកម្ពុជា)\s*$/i, '')
    .replace(/,\s*(Cambodia|ព្រះរាជាណាចក្រកម្ពុជា)\s*$/i, '')
    .replace(/,\s*\d{5,6}\s*$/i, '')
    .trim();
}

export async function downloadInvoicePdf({
  mode = 'invoice',
  invoice,
  school = {},
  paperWMm = 210,
  paperHMm = 297,
}) {
  const safeW = Math.max(80, Math.min(500, Number(paperWMm) || 210));
  const safeH = Math.max(100, Math.min(700, Number(paperHMm) || 297));

  try {
    await document.fonts?.load('700 28px "Noto Sans Khmer"');
    await document.fonts?.load('400 20px "Noto Sans Khmer"');
    await document.fonts?.ready;
  } catch {
    // ignore font loader failure
  }

  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const isReceipt = mode === 'receipt';
  const latestPayment = (invoice?.payments || [])[invoice?.payments?.length - 1];
  const docNo = isReceipt
    ? latestPayment?.referenceNo || invoice?.invoiceCode || '—'
    : invoice?.invoiceCode || '—';
  const docDate = isReceipt ? latestPayment?.paidAt || invoice?.dueDate : invoice?.dueDate;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';

  const pad = 76;
  const KM = '"Noto Sans Khmer", "Khmer OS Battambang", "Khmer OS", sans-serif';
  const SERIF = '"Times New Roman", Georgia, serif';

  // Logo + Centered KM/EN School Name
  const logoImg = await loadImage(school.logoUrl);
  if (logoImg) {
    ctx.drawImage(logoImg, pad, 62, 118, 118);
  }

  ctx.textAlign = 'center';
  ctx.font = `800 38px ${KM}`;
  ctx.fillText(school.nameKm || 'សាលារ៉ូបូតិច អេខាដេមី សៀមរាប', W / 2, 110);
  ctx.font = `400 28px ${SERIF}`;
  ctx.fillText(school.nameEn || 'RoboTech Academy Siem Reap', W / 2, 154);

  // VATTIN / Address / Phone
  ctx.textAlign = 'left';
  let y = 232;
  if (school.vattin) {
    ctx.font = `400 20px ${KM}`;
    ctx.fillText(`លេខអត្តសញ្ញាណកម្ម អតប(VATTIN): ${school.vattin}`, pad, y);
    y += 38;
  }
  const cleanAddrKm = cleanAddress(school.addressKm);
  if (cleanAddrKm) {
    ctx.font = `400 20px ${KM}`;
    ctx.fillText(`អាសយដ្ឋាន៖ ${cleanAddrKm}`, pad, y);
    y += 38;
  }
  const cleanAddrEn = cleanAddress(school.address);
  if (cleanAddrEn) {
    ctx.font = `400 20px ${SERIF}`;
    ctx.fillText(`Address: ${cleanAddrEn}`, pad, y);
    y += 38;
  }
  if (school.phone) {
    ctx.font = `400 20px ${KM}`;
    ctx.fillText(`លេខទូរសព្ទ: ${school.phone}`, pad, y);
    y += 42;
  }

  // Centered Title
  ctx.textAlign = 'center';
  ctx.font = `800 32px ${KM}`;
  ctx.fillText('វិក្កយបត្រ', W / 2, y + 18);
  ctx.font = `700 22px ${SERIF}`;
  ctx.fillText(isReceipt ? 'RECEIPT' : 'INVOICE', W / 2, y + 52);
  y += 108;

  // Customer Info (dotted rules)
  ctx.textAlign = 'left';
  ctx.font = `800 23px ${KM}`;
  ctx.fillText('អតិថិជន / Customer', pad, y);
  y += 44;

  const drawDottedField = (label, value, x, fy, totalW) => {
    ctx.font = `400 19px ${KM}`;
    ctx.fillText(label, x, fy);
    const lw = ctx.measureText(label).width + 8;
    ctx.font = `700 19px ${KM}`;
    ctx.fillText(String(value || ''), x + lw + 6, fy - 2);
    ctx.save();
    ctx.setLineDash([2, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + lw, fy + 4);
    ctx.lineTo(x + totalW, fy + 4);
    ctx.stroke();
    ctx.restore();
  };

  ctx.font = `400 19px ${KM}`;
  ctx.fillText('ព័ត៌មានសិស្ស / Student Information', pad, y);
  drawDottedField('លេខរៀងវិក្កយបត្រ / Invoice N°:', docNo, 680, y, W - pad - 680);
  y += 48;

  const enName = String(invoice?.studentId?.fullNameEn || '').trim();
  const kmName = String(invoice?.studentId?.fullNameKm || '').trim();
  const stuName = kmName && enName && kmName.toLowerCase() !== enName.toLowerCase()
    ? `${enName} (${kmName})`
    : enName || kmName || '';
  drawDottedField("ឈ្មោះសិស្ស / Student's Name:", stuName, pad, y, 580);
  drawDottedField('កាលបរិច្ឆេទ / Date:', docDate || invoice?.billingMonth || '', 680, y, W - pad - 680);
  y += 48;

  drawDottedField('លេខទូរសព្ទ / Telephone N°:', invoice?.studentId?.phone || '', pad, y, 580);
  y += 42;

  // 5-Column Official Table
  const cols = [74, 480, 180, 174, 180]; // sum = 1088 = W - 2*pad
  const colX = [pad];
  for (let i = 0; i < cols.length; i += 1) colX.push(colX[i] + cols[i]);
  const tableW = W - 2 * pad;

  const drawBox = (x, by, w, h) => {
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, by, w, h);
  };

  // Header
  const headH = 74;
  const headers = [
    ['ល.រ', 'No'],
    ['កម្មវិធីសិក្សា', 'Learning Program'],
    ['តម្លៃប្រចាំខែ', 'Monthly Fee'],
    ['តម្លៃជាវគ្គ', 'Course Fee'],
    ['តម្លៃប្រចាំឆមាស', 'Semester Fee'],
  ];
  for (let i = 0; i < cols.length; i += 1) {
    drawBox(colX[i], y, cols[i], headH);
    ctx.textAlign = i === 0 ? 'center' : 'left';
    const tx = i === 0 ? colX[i] + cols[i] / 2 : colX[i] + 12;
    ctx.font = `700 20px ${KM}`;
    ctx.fillText(headers[i][0], tx, y + 32);
    ctx.font = `400 17px ${SERIF}`;
    ctx.fillText(headers[i][1], tx, y + 58);
  }
  y += headH;

  // Item Rows (min 4)
  const rawItems = invoice?.items?.length > 0
    ? invoice.items
    : [{ label: `Monthly Tuition (${invoice?.billingMonth || ''})`, amountUsd: invoice?.subtotalUsd || invoice?.totalUsd || 0 }];
  const rows = [...rawItems];
  while (rows.length < 4) rows.push(null);

  const rowH = 56;
  rows.forEach((item, idx) => {
    for (let i = 0; i < cols.length; i += 1) drawBox(colX[i], y, cols[i], rowH);
    ctx.textAlign = 'center';
    ctx.font = `400 19px ${SERIF}`;
    ctx.fillText(String(idx + 1), colX[0] + cols[0] / 2, y + 34);
    if (item) {
      const ft = item.feeType || 'monthly';
      ctx.textAlign = 'left';
      ctx.font = `500 19px ${KM}`;
      ctx.fillText(String(item.label || ''), colX[1] + 12, y + 34);
      ctx.textAlign = 'right';
      ctx.font = `700 19px ${SERIF}`;
      const colRight = ft === 'course' ? colX[4] - 12 : ft === 'semester' ? colX[5] - 12 : colX[3] - 12;
      ctx.fillText(fmtMoney(item.amountUsd), colRight, y + 34);
    }
    y += rowH;
  });

  // Merged Policy Notes + Right 4-Row Summary
  const sumRowH = 64;
  const mergedH = sumRowH * 4;
  const mergedW = cols[0] + cols[1] + cols[2];
  drawBox(colX[0], y, mergedW, mergedH);

  ctx.textAlign = 'left';
  ctx.font = `400 18px ${KM}`;
  ctx.fillText('- បង់ប្រាក់ថ្លៃសិក្សាហើយមិនអាចស្នើសុំជាថវិកាវិញឡើយបើមាន', colX[0] + 16, y + 34);
  ctx.fillText('  ករណីសុំឈប់មុនកាលកំណត់ណាមួយ', colX[0] + 16, y + 66);
  ctx.fillText('- តម្រូវឱ្យបង់ប្រាក់ដែលនៅសល់មុនចូលសិក្សា', colX[0] + 16, y + 102);
  ctx.font = `700 19px ${KM}`;
  ctx.fillText('កំណត់សម្គាល់:', colX[0] + 16, y + 144);
  ctx.font = `700 17px ${SERIF}`;
  ctx.fillText('Note', colX[0] + 16, y + 170);
  if (invoice?.notes) {
    ctx.font = `400 17px ${KM}`;
    const lines = String(invoice.notes).split(/\r?\n/);
    let ny = y + 202;
    for (const rawLine of lines) {
      if (ny > y + mergedH - 12) break;
      const chunks = rawLine.match(/.{1,52}/g) || [''];
      for (const ch of chunks) {
        if (ny > y + mergedH - 12) break;
        ctx.fillText(ch, colX[0] + 16, ny);
        ny += 24;
      }
    }
  }

  const finalTotal = isReceipt
    ? (invoice?.paidUsd > 0 ? invoice.paidUsd : invoice?.totalUsd || 0)
    : (invoice?.balanceUsd !== undefined ? invoice.balanceUsd : invoice?.totalUsd || 0);

  const summaryRows = [
    ['តម្លៃសរុប', 'Sub Total', fmtMoney(invoice?.subtotalUsd || invoice?.totalUsd || 0)],
    ['តម្លៃកក់មុន', 'Deposit', invoice?.paidUsd > 0 ? fmtMoney(invoice.paidUsd) : ''],
    ['បញ្ចុះតម្លៃ', 'Discount', invoice?.discountUsd > 0 ? fmtMoney(invoice.discountUsd) : ''],
    ['តម្លៃបង់សរុប', 'Total (VAT included)', fmtMoney(finalTotal)],
  ];

  summaryRows.forEach(([km, en, val], idx) => {
    const ry = y + idx * sumRowH;
    drawBox(colX[3], ry, cols[3], sumRowH);
    drawBox(colX[4], ry, cols[4], sumRowH);
    ctx.textAlign = 'center';
    ctx.font = `700 18px ${KM}`;
    ctx.fillText(km, colX[3] + cols[3] / 2, ry + 26);
    ctx.font = `700 15px ${SERIF}`;
    ctx.fillText(en, colX[3] + cols[3] / 2, ry + 50);
    ctx.textAlign = 'right';
    ctx.font = `700 ${idx === 3 ? 21 : 19}px ${SERIF}`;
    ctx.fillText(val, colX[5] - 12, ry + 39);
  });

  // Signatures
  const sigY = y + mergedH + 150;
  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(pad + 30, sigY);
  ctx.lineTo(pad + 340, sigY);
  ctx.moveTo(W - pad - 340, sigY);
  ctx.lineTo(W - pad - 30, sigY);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = `400 20px ${KM}`;
  ctx.fillText('ហត្ថលេខាអតិថិជន', pad + 185, sigY + 42);
  ctx.fillText('ហត្ថលេខាអ្នកទទួល', W - pad - 185, sigY + 42);
  ctx.font = `400 18px ${SERIF}`;
  ctx.fillText("Customer's Signature", pad + 185, sigY + 72);
  ctx.fillText("Receiver's Signature", W - pad - 185, sigY + 72);

  // Convert canvas to JPEG bytes -> embed into exact mm PDF
  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const binStr = atob(dataUrl.split(',')[1]);
  const jpegBytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i += 1) {
    jpegBytes[i] = binStr.charCodeAt(i);
  }

  const blob = buildPdfFromJpeg(jpegBytes, W, H, safeW, safeH);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${docNo}-${safeW}x${safeH}mm.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

import { resolveMediaUrl } from '@/lib/api';

function loadImg(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = resolveMediaUrl(url);
  });
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function canvasToA4LandscapePdfBlob(canvas) {
  const W = canvas.width;
  const H = canvas.height;
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const binStr = atob(jpegDataUrl.split(',')[1]);
  const imgBytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i += 1) imgBytes[i] = binStr.charCodeAt(i);

  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let totalLen = 0;
  const pushStr = (s) => {
    const b = enc.encode(s);
    chunks.push(b);
    totalLen += b.length;
  };
  const startObj = (n) => {
    offsets[n] = totalLen;
    pushStr(`${n} 0 obj\n`);
  };

  pushStr('%PDF-1.4\n');
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  startObj(3);
  pushStr('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');
  startObj(4);
  pushStr(`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
  chunks.push(imgBytes);
  totalLen += imgBytes.length;
  pushStr('\nendstream\nendobj\n');
  const contentStream = 'q\n841.89 0 0 595.28 0 0 cm\n/Im0 Do\nQ\n';
  startObj(5);
  pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);
  const xrefOffset = totalLen;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}

export async function downloadWorkConfirmationPdf({
  doc,
  schoolSettings,
  purposeLabel = 'official',
  employmentLabel = 'Full-Time',
  filename = 'work-confirmation.pdf',
}) {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load('700 28px "Noto Sans Khmer"'),
        document.fonts.load('400 22px "Noto Sans Khmer"'),
      ]);
      await document.fonts.ready;
    } catch {
      // Fallback
    }
  }

  const khFont = '"Noto Sans Khmer", "Khmer OS Battambang", "Khmer OS", sans-serif';
  const primary = '#0a2558';
  const accent = '#d4af37';

  const schoolEn = doc.branchId?.name?.en || schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap';
  const schoolKm = doc.branchId?.name?.km || schoolSettings?.schoolName?.km || '';
  const tagline = schoolSettings?.tagline?.en || 'Learn • Code • Innovate';
  const logoUrl = doc.branchId?.logoUrl || schoolSettings?.logoUrl || '';
  const addressEn = doc.branchId?.address?.en || schoolSettings?.address?.en || 'Phnom Penh, Cambodia';
  const phone = doc.branchId?.phone || schoolSettings?.phone || '';
  const email = doc.branchId?.email || schoolSettings?.email || '';
  const website = schoolSettings?.websiteUrl || '';
  const teacherName = doc.teacherId?.fullName?.en || 'Teacher Name';
  const staffCode = doc.teacherId?.staffCode || '';
  const positionEn = doc.positionLabel?.en || doc.teacherId?.position?.en || 'Teacher';
  const issueStr = doc.issueDate
    ? new Date(doc.issueDate).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—';
  const startStr = doc.startDate
    ? new Date(doc.startDate).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  const W = 1920;
  const H = 1358;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Base gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.55, '#f9fbff');
  bg.addColorStop(1, '#eef4fc');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const logoImg = await loadImg(logoUrl);

  // Top-left ribbon
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(500, 0); ctx.bezierCurveTo(320, 45, 160, 170, 0, 380);
  ctx.closePath(); ctx.fillStyle = primary; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 335); ctx.bezierCurveTo(150, 160, 310, 48, 480, 0); ctx.lineTo(520, 0); ctx.bezierCurveTo(330, 58, 165, 180, 0, 378);
  ctx.closePath(); ctx.fillStyle = accent; ctx.fill();
  ctx.restore();

  // Bottom-right ribbon
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(W, H); ctx.lineTo(W - 960, H); ctx.bezierCurveTo(W - 640, H - 55, W - 310, H - 180, W, H - 360);
  ctx.closePath(); ctx.fillStyle = primary; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, H - 325); ctx.bezierCurveTo(W - 300, H - 165, W - 620, H - 50, W - 920, H); ctx.lineTo(W - 965, H); ctx.bezierCurveTo(W - 640, H - 55, W - 310, H - 180, W, H - 362);
  ctx.closePath(); ctx.fillStyle = accent; ctx.fill();
  ctx.restore();

  // Footer tagline on bottom-right ribbon
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 800 28px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Build a Smarter Future', W - 56, H - 40);
  ctx.restore();

  // Faded school logo watermark on right
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.drawImage(logoImg, W - 560, H / 2 - 220, 440, 440);
    ctx.restore();
  }

  // Header: Logo + Divider + School Name (left)
  let leftX = 240;
  if (logoImg) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(leftX, 86, 128, 128, 22);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(logoImg, leftX + 10, 96, 108, 108);
    ctx.restore();
    leftX += 156;
  }
  ctx.fillStyle = primary;
  ctx.fillRect(leftX, 96, 5, 112);
  leftX += 28;
  ctx.textAlign = 'left';
  ctx.fillStyle = primary;
  ctx.font = '900 46px sans-serif';
  ctx.fillText(schoolEn, leftX, 144, 680);
  if (schoolKm) {
    ctx.font = `700 24px ${khFont}`;
    ctx.fillText(schoolKm, leftX, 180, 680);
  }
  ctx.font = 'italic 600 21px sans-serif';
  ctx.fillStyle = '#133a7a';
  ctx.fillText(`— ${tagline} —`, leftX, 212);

  // Header Right: Contact Stack
  const contactItems = [addressEn, phone, email, website].filter(Boolean);
  ctx.textAlign = 'left';
  ctx.font = '500 20px sans-serif';
  contactItems.forEach((val, idx) => {
    const cy = 108 + idx * 36;
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(W - 490, cy - 6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillText(String(val), W - 468, cy, 400);
  });

  // Ribbon Title Banner
  const bannerY = 290;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(110, bannerY + 44);
  ctx.lineTo(W - 110, bannerY + 44);
  ctx.stroke();

  const bw = 780;
  const bh = 88;
  const bx = W / 2 - bw / 2;
  ctx.fillStyle = primary;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(bx, bannerY, bw, bh, 44);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('Work Confirmation Letter', W / 2, bannerY + 60);

  // Body Text
  const marginX = 120;
  const maxBodyW = W - marginX * 2 - 260;
  let y = 456;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = '600 26px sans-serif';
  ctx.fillText(`Date: ${issueStr}`, marginX, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = primary;
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`Ref: ${doc.referenceCode}`, W - marginX, y);

  y += 66;
  ctx.textAlign = 'left';
  ctx.fillStyle = primary;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('To Whom It May Concern,', marginX, y);

  y += 56;
  ctx.fillStyle = '#1e293b';
  ctx.font = '30px Georgia, serif';
  const mainPara = `This is to confirm that ${teacherName}${staffCode ? ` (ID: ${staffCode})` : ''} has been employed at ${schoolEn} as a ${positionEn} (${employmentLabel})${startStr ? ` since ${startStr}` : ''}.`;
  for (const ln of wrapText(ctx, mainPara, maxBodyW)) {
    ctx.fillText(ln, marginX, y);
    y += 44;
  }

  y += 18;
  const bodyEn = doc.bodyText?.en || 'This letter certifies that the individual named above is currently employed in good standing with our institution.';
  for (const ln of wrapText(ctx, bodyEn, maxBodyW)) {
    ctx.fillText(ln, marginX, y);
    y += 44;
  }

  if (doc.includeSalary) {
    y += 18;
    ctx.fillStyle = '#eff6ff';
    ctx.strokeStyle = '#bfdbfe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(marginX, y - 30, 560, 54, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = primary;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`Gross Monthly Salary: $${doc.monthlySalaryUsd} USD / month`, marginX + 20, y + 5);
    y += 58;
  }

  y += 18;
  ctx.fillStyle = '#1e293b';
  ctx.font = '30px Georgia, serif';
  ctx.fillText(`This letter is issued upon request for ${purposeLabel} purposes.`, marginX, y);

  if (doc.bodyText?.km) {
    y += 50;
    ctx.fillStyle = '#475569';
    ctx.font = `400 22px ${khFont}`;
    ctx.fillText(doc.bodyText.km, marginX, y, maxBodyW);
  }

  // Footer: Signature (left) + Gold Seal (center)
  const sigY = H - 230;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Sincerely yours,', marginX, sigY - 96);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(marginX, sigY);
  ctx.lineTo(marginX + 420, sigY);
  ctx.stroke();

  ctx.fillStyle = primary;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(doc.signatoryName || 'School Director', marginX, sigY + 42);
  ctx.fillStyle = '#475569';
  ctx.font = '22px sans-serif';
  ctx.fillText(doc.signatoryTitle?.en || 'Director', marginX, sigY + 74);
  ctx.fillText(schoolEn, marginX, sigY + 104);

  // Scalloped gold seal
  const sx = marginX + 640;
  const sy = H - 210;
  ctx.save();
  const sg = ctx.createRadialGradient(sx - 24, sy - 24, 12, sx, sy, 92);
  sg.addColorStop(0, '#fff3b0');
  sg.addColorStop(0.55, accent);
  sg.addColorStop(1, '#8f6510');
  ctx.fillStyle = sg;
  ctx.beginPath();
  const spikes = 22;
  for (let i = 0; i < spikes * 2; i += 1) {
    const r = i % 2 === 0 ? 88 : 76;
    const ang = (i * Math.PI) / spikes;
    const px = sx + Math.cos(ang) * r;
    const py = sy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8f6510';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(sx, sy, 64, 0, Math.PI * 2);
  ctx.strokeStyle = '#fff3b0';
  ctx.lineWidth = 3;
  ctx.stroke();

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 19, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.clip();
    ctx.drawImage(logoImg, sx - 17, sy - 39, 34, 34);
    ctx.restore();
  }
  ctx.fillStyle = primary;
  ctx.textAlign = 'center';
  ctx.font = '900 12px sans-serif';
  const words = schoolEn.toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length <= 2) {
    ctx.fillText(words.join(' '), sx, sy + 14, 112);
  } else {
    const mid = Math.ceil(words.length / 2);
    ctx.fillText(words.slice(0, mid).join(' '), sx, sy + 8, 112);
    ctx.fillText(words.slice(mid).join(' '), sx, sy + 24, 112);
  }
  ctx.font = '14px sans-serif';
  ctx.fillText('★★★', sx, sy + 44);
  ctx.restore();

  const pdfBlob = canvasToA4LandscapePdfBlob(canvas);
  const blobUrl = URL.createObjectURL(pdfBlob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = blobUrl;
  link.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}

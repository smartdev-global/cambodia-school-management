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

function drawGoldSeal(ctx, sx, sy, primary, accent, schoolEn, logoImg, showLogo) {
  ctx.save();
  // Dovetail ribbons
  const drawRibbon = (offsetX, angle) => {
    ctx.save();
    ctx.translate(sx + offsetX, sy + 52);
    ctx.rotate(angle);
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(22, 0);
    ctx.lineTo(22, 74);
    ctx.lineTo(0, 56);
    ctx.lineTo(-22, 74);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  };
  drawRibbon(-20, 0.22);
  drawRibbon(20, -0.22);

  // Scalloped gold rosette
  const sg = ctx.createRadialGradient(sx - 22, sy - 22, 10, sx, sy, 84);
  sg.addColorStop(0, '#fff3b0');
  sg.addColorStop(0.55, accent);
  sg.addColorStop(1, '#8f6510');
  ctx.fillStyle = sg;
  ctx.beginPath();
  const spikes = 22;
  for (let i = 0; i < spikes * 2; i += 1) {
    const r = i % 2 === 0 ? 82 : 71;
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
  ctx.arc(sx, sy, 58, 0, Math.PI * 2);
  ctx.strokeStyle = '#fff3b0';
  ctx.lineWidth = 3;
  ctx.stroke();

  if (logoImg && showLogo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.clip();
    ctx.drawImage(logoImg, sx - 16, sy - 38, 32, 32);
    ctx.restore();
  }

  ctx.fillStyle = primary;
  ctx.textAlign = 'center';
  ctx.font = '900 11px sans-serif';
  const words = schoolEn.toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length <= 2) {
    ctx.fillText(words.join(' '), sx, sy + (logoImg && showLogo ? 14 : 2), 104);
  } else {
    const mid = Math.ceil(words.length / 2);
    ctx.fillText(words.slice(0, mid).join(' '), sx, sy + (logoImg && showLogo ? 8 : -6), 104);
    ctx.fillText(words.slice(mid).join(' '), sx, sy + (logoImg && showLogo ? 22 : 10), 104);
  }
  ctx.font = '12px sans-serif';
  ctx.fillText('★★★', sx, sy + 40);
  ctx.restore();
}

export async function downloadCertificatePdf({
  primaryColor = '#0a2558',
  accentColor = '#d4af37',
  layoutStyle = 'ribbon',
  fontStyle = 'classic_serif',
  backgroundPattern = 'dots',
  backgroundOpacity = 100,
  framePadding = null,
  contentScale = 100,
  verifyPosition = 'top-right',
  schoolNameEn = 'RoboTech Academy Siem Reap',
  schoolNameKm = '',
  logoUrl = '',
  tagline = 'Learn • Code • Innovate',
  titleEn = 'Certificate of Completion',
  titleKm = 'វិញ្ញាបនបត្របញ្ជាក់ការសិក្សា',
  introText = 'This is to certify that',
  completionText = 'has successfully completed the course',
  coursePrefix = '</>',
  studentNameEn = 'Student Full Name',
  studentNameKm = '',
  courseLabel = 'AI & Python Programming',
  descriptionEn = '',
  descriptionKm = '',
  issueDateText = '',
  sessionsCount = 0,
  signatoryName = 'School Director',
  signatoryTitle = 'Director',
  signatureImageUrl = '',
  backgroundImageUrl = '',
  frameImageUrl = '',
  certificateCode = 'CERT-2026-SAMPLE',
  verificationCode = 'VRF-SAMPLE',
  showLogo = true,
  showTagline = true,
  showSeal = true,
  showVerifyCode = true,
  showSessions = true,
  sealPosition = 'left',
  dualSignatory = false,
  signatory2Name = 'Academic Lead',
  signatory2Title = 'Lead Instructor',
  signature2ImageUrl = '',
  filename = 'certificate.pdf',
}) {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load('700 34px "Noto Sans Khmer"'),
        document.fonts.load('400 22px "Noto Sans Khmer"'),
      ]);
      await document.fonts.ready;
    } catch {
      // Proceed with fallback
    }
  }

  const khFont = '"Noto Sans Khmer", "Khmer OS Battambang", "Khmer OS", sans-serif';
  const titleFont =
    fontStyle === 'modern_sans'
      ? '900 72px sans-serif'
      : fontStyle === 'academic'
        ? '800 66px Georgia, serif'
        : 'bold 76px Georgia, serif';
  const nameFont =
    fontStyle === 'modern_sans'
      ? '800 76px sans-serif'
      : fontStyle === 'academic'
        ? 'bold 78px Georgia, serif'
        : 'italic bold 80px Georgia, serif';

  const W = 1920;
  const H = 1358; // exact A4 Landscape (297 / 210)
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Base gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#ffffff');
  bgGrad.addColorStop(0.55, '#f8fbff');
  bgGrad.addColorStop(1, '#eef4fc');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const [bgImg, frameImg, logoImg, sig1Img, sig2Img] = await Promise.all([
    loadImg(backgroundImageUrl),
    loadImg(layoutStyle === 'custom_frame' ? frameImageUrl : ''),
    loadImg(showLogo ? logoUrl : ''),
    loadImg(signatureImageUrl),
    loadImg(dualSignatory ? signature2ImageUrl : ''),
  ]);

  if (bgImg) {
    ctx.save();
    ctx.globalAlpha = Math.min(100, Math.max(10, Number(backgroundOpacity) || 100)) / 100;
    ctx.drawImage(bgImg, 0, 0, W, H);
    ctx.restore();
  } else if (backgroundPattern === 'dots') {
    ctx.fillStyle = `${primaryColor}10`;
    for (let x = 28; x < W; x += 56) {
      for (let y = 28; y < H; y += 56) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (backgroundPattern === 'grid') {
    ctx.strokeStyle = `${primaryColor}0d`;
    ctx.lineWidth = 1.5;
    for (let x = 0; x < W; x += 56) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 56) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
  }

  // Built-in layouts (when no custom frame image)
  if (layoutStyle === 'custom_frame' && frameImg) {
    ctx.drawImage(frameImg, 0, 0, W, H);
  } else if (layoutStyle === 'classic_frame') {
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 12;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(46, 46, W - 92, H - 92);
    [[24, 24], [W - 24, 24], [24, H - 24], [W - 24, H - 24]].forEach(([dx, dy]) => {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = accentColor;
      ctx.fillRect(-14, -14, 28, 28);
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(-14, -14, 28, 28);
      ctx.restore();
    });
  } else if (layoutStyle === 'modern_minimal') {
    ctx.fillStyle = primaryColor;
    ctx.fillRect(0, 0, 44, H);
    ctx.fillStyle = accentColor;
    ctx.fillRect(44, 0, 12, H);
  } else {
    // Ribbon default
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(540, 0); ctx.bezierCurveTo(350, 50, 170, 180, 0, 410);
    ctx.closePath(); ctx.fillStyle = primaryColor; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 365); ctx.bezierCurveTo(160, 180, 330, 55, 520, 0); ctx.lineTo(560, 0); ctx.bezierCurveTo(355, 65, 175, 195, 0, 405);
    ctx.closePath(); ctx.fillStyle = accentColor; ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(W, H); ctx.lineTo(W - 540, H); ctx.bezierCurveTo(W - 350, H - 50, W - 170, H - 180, W, H - 410);
    ctx.closePath(); ctx.fillStyle = primaryColor; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(W, H - 365); ctx.bezierCurveTo(W - 160, H - 180, W - 330, H - 55, W - 520, H); ctx.lineTo(W - 560, H); ctx.bezierCurveTo(W - 355, H - 65, W - 175, H - 195, W, H - 405);
    ctx.closePath(); ctx.fillStyle = accentColor; ctx.fill();
    ctx.restore();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, W - 56, H - 56);
  }

  // Verify code chip
  if (showVerifyCode) {
    const cw = 276;
    const ch = 72;
    const vx = verifyPosition.includes('left') ? 68 : W - cw - 68;
    const vy = verifyPosition.includes('bottom') ? H - ch - 58 : 58;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(vx, vy, cw, ch, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = primaryColor;
    ctx.font = 'bold 19px monospace';
    ctx.textAlign = verifyPosition.includes('left') ? 'left' : 'right';
    const tx = verifyPosition.includes('left') ? vx + 18 : vx + cw - 18;
    ctx.fillText(`ID: ${certificateCode}`, tx, vy + 31);
    ctx.fillStyle = '#64748b';
    ctx.font = '15px monospace';
    ctx.fillText(`Verify: ${verificationCode}`, tx, vy + 55);
    ctx.restore();
  }

  // Safe inner area derived from template framePadding (2x preview scale)
  const scale = Math.min(115, Math.max(75, Number(contentScale) || 100)) / 100;
  const pTop = Number(framePadding?.top ?? 28) * 2.1;
  const pRight = Number(framePadding?.right ?? 44) * 2.1;
  const pBottom = Number(framePadding?.bottom ?? 36) * 2.1;
  const pLeft = Number(framePadding?.left ?? (layoutStyle === 'modern_minimal' ? 56 : 44)) * 2.1;

  const areaX = pLeft;
  const areaY = pTop;
  const areaW = W - pLeft - pRight;
  const areaH = H - pTop - pBottom;
  const cx = areaX + areaW / 2;

  ctx.save();
  ctx.translate(cx, areaY + areaH / 2);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -(areaY + areaH / 2));

  // Distribute vertical zones cleanly inside [areaY .. areaY + areaH]
  const pctY = (f) => areaY + areaH * f;

  // 1. Header: Logo + School Name + Tagline
  const hdrY = pctY(0.06);
  ctx.textAlign = 'center';
  if (logoImg && showLogo) {
    ctx.font = '800 36px sans-serif';
    const nameW = ctx.measureText(schoolNameEn).width;
    const totalHdrW = 86 + 20 + nameW;
    const startX = cx - totalHdrW / 2;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(startX, hdrY, 82, 82, 16);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(logoImg, startX + 7, hdrY + 7, 68, 68);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = primaryColor;
    ctx.fillText(schoolNameEn, startX + 102, hdrY + 36);
    if (schoolNameKm) {
      ctx.font = `700 20px ${khFont}`;
      ctx.fillText(schoolNameKm, startX + 102, hdrY + 68);
    }
  } else {
    ctx.fillStyle = primaryColor;
    ctx.font = '800 38px sans-serif';
    ctx.fillText(schoolNameEn, cx, hdrY + 38);
    if (schoolNameKm) {
      ctx.font = `700 20px ${khFont}`;
      ctx.fillText(schoolNameKm, cx, hdrY + 70);
    }
  }
  if (showTagline && tagline) {
    ctx.textAlign = 'center';
    ctx.fillStyle = primaryColor;
    ctx.font = 'italic 600 20px sans-serif';
    ctx.fillText(tagline, cx, hdrY + 114);
  }

  // 2. Title + Intro
  const titleY = pctY(0.28);
  ctx.textAlign = 'center';
  ctx.fillStyle = primaryColor;
  ctx.font = titleFont;
  ctx.fillText(fontStyle === 'academic' ? (titleEn || '').toUpperCase() : titleEn, cx, titleY);
  if (titleKm) {
    ctx.font = `700 32px ${khFont}`;
    ctx.fillText(titleKm, cx, titleY + 52);
  }
  if (introText) {
    ctx.fillStyle = '#475569';
    ctx.font = 'italic 24px sans-serif';
    ctx.fillText(introText, cx, titleY + (titleKm ? 102 : 66));
  }

  // 3. Student Name + Gold Diamond Divider
  const nameY = pctY(0.49);
  ctx.fillStyle = primaryColor;
  ctx.font = nameFont;
  ctx.fillText(studentNameEn, cx, nameY);
  const showKmName =
    Boolean(studentNameKm) &&
    studentNameKm.trim().toLowerCase() !== (studentNameEn || '').trim().toLowerCase();
  if (showKmName) {
    ctx.font = `700 32px ${khFont}`;
    ctx.fillText(studentNameKm, cx, nameY + 48);
  }
  const divY = nameY + (showKmName ? 76 : 36);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 380, divY); ctx.lineTo(cx - 22, divY);
  ctx.moveTo(cx + 22, divY); ctx.lineTo(cx + 380, divY);
  ctx.stroke();
  ctx.save();
  ctx.translate(cx, divY);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = accentColor;
  ctx.fillRect(-9, -9, 18, 18);
  ctx.restore();

  // 4. Completion + Course Pill + Description + Date
  const courseZoneY = pctY(0.60);
  if (completionText) {
    ctx.fillStyle = '#334155';
    ctx.font = '500 25px sans-serif';
    ctx.fillText(completionText, cx, courseZoneY);
  }
  const prefixStr = coursePrefix ? `${coursePrefix}  ` : '';
  const pillW = Math.min(1060, Math.max(540, (prefixStr.length + courseLabel.length) * 25 + 150));
  const pillY = courseZoneY + 24;
  ctx.fillStyle = primaryColor;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cx - pillW / 2, pillY, pillW, 78, 39);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(`${prefixStr}${courseLabel}`, cx, pillY + 51);

  if (descriptionEn) {
    ctx.fillStyle = '#475569';
    ctx.font = '22px sans-serif';
    ctx.fillText(descriptionEn, cx, pillY + 118, areaW * 0.78);
  }
  if (descriptionKm) {
    ctx.fillStyle = '#64748b';
    ctx.font = `400 20px ${khFont}`;
    ctx.fillText(descriptionKm, cx, pillY + 150, areaW * 0.78);
  }
  const sessionSuffix = showSessions && sessionsCount > 0 ? ` • ${sessionsCount} Sessions` : '';
  ctx.fillStyle = '#1e293b';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(`Given this ${issueDateText}${sessionSuffix}`, cx, pillY + 194);

  // 5. Footer: Seal + Signatory / Dual Signatory
  const footerLineY = pctY(0.90);
  const drawSig = (x, name, title, img) => {
    if (img) {
      ctx.drawImage(img, x - 95, footerLineY - 76, 190, 68);
    } else {
      ctx.fillStyle = accentColor;
      ctx.font = '28px sans-serif';
      ctx.fillText('★', x, footerLineY - 14);
    }
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 210, footerLineY);
    ctx.lineTo(x + 210, footerLineY);
    ctx.stroke();
    ctx.fillStyle = primaryColor;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(name, x, footerLineY + 34);
    ctx.fillStyle = '#475569';
    ctx.font = '19px sans-serif';
    ctx.fillText(title, x, footerLineY + 62, 420);
  };

  if (dualSignatory) {
    drawSig(areaX + areaW * 0.2, signatoryName, `${signatoryTitle}, ${schoolNameEn}`, sig1Img);
    if (showSeal) drawGoldSeal(ctx, cx, footerLineY - 40, primaryColor, accentColor, schoolNameEn, logoImg, showLogo);
    drawSig(areaX + areaW * 0.8, signatory2Name, signatory2Title, sig2Img);
  } else if (sealPosition === 'center') {
    drawSig(areaX + areaW * 0.2, signatoryName, `${signatoryTitle}, ${schoolNameEn}`, sig1Img);
    if (showSeal) drawGoldSeal(ctx, cx, footerLineY - 40, primaryColor, accentColor, schoolNameEn, logoImg, showLogo);
  } else if (sealPosition === 'right') {
    drawSig(cx, signatoryName, `${signatoryTitle}, ${schoolNameEn}`, sig1Img);
    if (showSeal) drawGoldSeal(ctx, areaX + areaW - 140, footerLineY - 40, primaryColor, accentColor, schoolNameEn, logoImg, showLogo);
  } else {
    if (showSeal) drawGoldSeal(ctx, areaX + 140, footerLineY - 40, primaryColor, accentColor, schoolNameEn, logoImg, showLogo);
    drawSig(cx, signatoryName, `${signatoryTitle}, ${schoolNameEn}`, sig1Img);
  }

  ctx.restore();

  const pdfBlob = canvasToA4LandscapePdfBlob(canvas);
  const blobUrl = URL.createObjectURL(pdfBlob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = blobUrl;
  link.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}

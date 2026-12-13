/**
 * High-resolution A4 Portrait Wall QR Poster PNG downloader (1240 x 1754 px).
 * Supports Khmer Unicode via Noto Sans Khmer and real school/branch logo.
 */

function loadImg(url) {
  return new Promise((resolve) => {
    if (!url) { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export async function downloadWallQrPosterPng({
  qrDataUrl,
  branchNameEn = 'School Campus',
  branchNameKm = '',
  branchCode = 'BRANCH',
  logoUrl = '',
  gpsRadiusMeters = 150,
  badgeLabel = 'SCAN QR FOR ATTENDANCE',
  filenameSuffix = 'attendance',
  steps = [
    '1. Open your phone camera & scan this QR code.',
    '2. Choose Teacher or Student & enter your ID Code.',
    '3. Allow Location (GPS) access & tap Check In.',
  ],
}) {
  if (!qrDataUrl) return;
  try {
    await document.fonts?.load('700 32px "Noto Sans Khmer"');
    await document.fonts?.ready;
  } catch {
    // fallback font
  }

  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // White background with navy outer border
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#0a2558';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, W - 22, H - 22);

  // Navy header block + gold divider
  ctx.fillStyle = '#0a2558';
  ctx.fillRect(22, 22, W - 44, 410);
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(22, 432, W - 44, 16);

  // Logo
  const logoImg = await loadImg(logoUrl);
  let titleY = 175;
  if (logoImg) {
    ctx.save();
    roundRect(ctx, W / 2 - 74, 62, 148, 148, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.clip();
    ctx.drawImage(logoImg, W / 2 - 64, 72, 128, 128);
    ctx.restore();
    titleY = 266;
  }

  // Branch Name EN + KM
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 48px "Segoe UI", Arial, sans-serif';
  ctx.fillText(branchNameEn, W / 2, titleY);

  if (branchNameKm) {
    ctx.font = '600 30px "Noto Sans Khmer", Arial, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(branchNameKm, W / 2, titleY + 48);
  }

  // Gold Badge Pill
  roundRect(ctx, W / 2 - 290, 344, 580, 62, 31);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.fillStyle = '#0a2558';
  ctx.font = '900 24px "Segoe UI", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeLabel, W / 2, 376);
  ctx.textBaseline = 'alphabetic';

  // Gold-framed QR Code
  const qrSize = 640;
  const qrX = (W - qrSize) / 2;
  const qrY = 530;
  ctx.save();
  roundRect(ctx, qrX - 30, qrY - 30, qrSize + 60, qrSize + 60, 36);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.restore();

  const qrImg = await loadImg(qrDataUrl);
  if (qrImg) {
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  }

  // GPS Pill
  roundRect(ctx, W / 2 - 330, 1265, 660, 62, 31);
  ctx.fillStyle = '#ecfdf5';
  ctx.fill();
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#065f46';
  ctx.font = '800 23px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`GPS Verified • Within ${gpsRadiusMeters}m of campus`, W / 2, 1304);

  // Instructions Card
  roundRect(ctx, 130, 1385, W - 260, 235, 24);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0a2558';
  ctx.font = '800 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText('How to Check In:', 175, 1440);
  ctx.fillStyle = '#334155';
  ctx.font = '600 23px "Segoe UI", Arial, sans-serif';
  steps.forEach((line, i) => {
    ctx.fillText(line, 175, 1492 + i * 44);
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`${branchNameEn} • Official Attendance QR Poster`, W / 2, 1685);

  const link = document.createElement('a');
  link.download = `${branchCode}-${filenameSuffix}-qr-poster.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  link.remove();
}

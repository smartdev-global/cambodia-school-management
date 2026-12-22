'use client';

import { Award } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/api';

const FONT_CLASS_MAP = {
  classic_serif: { title: 'font-serif font-extrabold', name: 'font-serif italic font-bold' },
  modern_sans: { title: 'font-sans font-black tracking-tight', name: 'font-sans font-extrabold' },
  academic: { title: 'font-serif uppercase tracking-wider font-extrabold', name: 'font-serif font-bold' },
};

/**
 * Shared A4 Landscape (297 x 210 mm) certificate renderer used by BOTH
 * Certificate Preview/Print and Certificate Templates Live Preview
 * so the design is 100% identical everywhere.
 */
export function CertificateCanvas({
  primaryColor = '#0a2558',
  accentColor = '#d4af37',
  layoutStyle = 'ribbon',
  fontStyle = 'classic_serif',
  backgroundPattern = 'dots',
  backgroundOpacity = 100,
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
  courseLabel = 'Sample Course Name',
  descriptionEn = 'has successfully completed the course requirements with dedication and excellence.',
  descriptionKm = 'បានបញ្ចប់វគ្គសិក្សាដោយជោគជ័យ និងទទួលបានលទ្ធផលល្អប្រសើរ។',
  issueDateText = 'December 12, 2026',
  sessionsCount = 0,
  signatoryName = 'School Director',
  signatoryTitle = 'Director',
  signatureImageUrl = '',
  backgroundImageUrl = '',
  frameImageUrl = '',
  frameInsetPx = 0,
  framePadding = null,
  contentScale = 100,
  contentGap = 'normal',
  verifyPosition = 'top-right',
  certificateCode = 'CERT-2026-SAMPLE',
  verificationCode = 'VRF-SAMPLE',
  showLogo = true,
  showTagline = true,
  showSeal = true,
  showVerifyCode = true,
  sealPosition = 'left',
  dualSignatory = false,
  signatory2Name = 'Academic Lead',
  signatory2Title = 'Lead Instructor',
  signature2ImageUrl = '',
  printable = false,
}) {
  const showKmName =
    Boolean(studentNameKm) &&
    studentNameKm.trim().toLowerCase() !== (studentNameEn || '').trim().toLowerCase();

  const fontPair = FONT_CLASS_MAP[fontStyle] || FONT_CLASS_MAP.classic_serif;
  const bgOpacityVal = Math.min(100, Math.max(10, Number(backgroundOpacity) || 100)) / 100;
  const scaleFactor = Math.min(115, Math.max(75, Number(contentScale) || 100)) / 100;
  const baseInset = layoutStyle === 'custom_frame' ? Number(frameInsetPx || 0) : 0;
  const padTop = framePadding?.top ?? 24 + baseInset;
  const padRight = framePadding?.right ?? 40 + baseInset;
  const padBottom = framePadding?.bottom ?? 32 + baseInset;
  const padLeft = framePadding?.left ?? (layoutStyle === 'modern_minimal' ? 56 : 40 + baseInset);
  const gapCls = contentGap === 'compact' ? 'gap-1' : contentGap === 'spacious' ? 'gap-4' : 'gap-2';
  const verifyPosCls =
    verifyPosition === 'top-left'
      ? 'top-6 left-7 text-left'
      : verifyPosition === 'bottom-right'
        ? 'bottom-6 right-7 text-right'
        : verifyPosition === 'bottom-left'
          ? 'bottom-6 left-7 text-left'
          : 'top-6 right-7 text-right';

  return (
    <div
      className={`${printable ? 'print-certificate' : ''} relative mx-auto w-full max-w-[960px] aspect-[1.414/1] bg-gradient-to-br from-[#ffffff] via-[#f8fbff] to-[#eef4fc] rounded-lg overflow-hidden shadow-xl select-none`}
      style={{ border: layoutStyle === 'modern_minimal' || (layoutStyle === 'custom_frame' && frameImageUrl) ? 'none' : `3px solid ${accentColor}` }}
    >
      {/* Optional custom background image with adjustable opacity */}
      {backgroundImageUrl && (
        <div
          className="absolute inset-0 bg-cover bg-center pointer-events-none"
          style={{
            backgroundImage: `url(${resolveMediaUrl(backgroundImageUrl)})`,
            opacity: bgOpacityVal,
          }}
        />
      )}

      {/* Background pattern */}
      {!backgroundImageUrl && backgroundPattern === 'dots' && (
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(${primaryColor} 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
          }}
        />
      )}
      {!backgroundImageUrl && backgroundPattern === 'grid' && (
        <div
          className="absolute inset-0 opacity-[0.05] pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(${primaryColor} 1px, transparent 1px), linear-gradient(90deg, ${primaryColor} 1px, transparent 1px)`,
            backgroundSize: '28px 28px',
          }}
        />
      )}

      {/* Layout 1: Sweeping Corner Ribbons */}
      {!backgroundImageUrl && layoutStyle === 'ribbon' && (
        <>
          <div className="absolute inset-3 rounded-sm pointer-events-none" style={{ border: `1.5px solid ${accentColor}` }} />
          <svg viewBox="0 0 320 220" className="absolute top-0 left-0 w-[30%] h-auto pointer-events-none" preserveAspectRatio="none">
            <path d="M0,0 L290,0 C190,25 90,95 0,210 Z" fill={primaryColor} />
            <path d="M0,0 L240,0 C150,22 70,82 0,175 Z" fill="#133a7a" opacity="0.55" />
            <path d="M0,185 C85,90 175,28 280,0 L300,0 C190,32 95,100 0,208 Z" fill={accentColor} />
          </svg>
          <svg viewBox="0 0 320 220" className="absolute bottom-0 right-0 w-[30%] h-auto pointer-events-none" preserveAspectRatio="none">
            <path d="M320,220 L30,220 C130,195 230,125 320,10 Z" fill={primaryColor} />
            <path d="M320,220 L80,220 C170,198 250,138 320,45 Z" fill="#133a7a" opacity="0.55" />
            <path d="M320,35 C235,130 145,192 40,220 L20,220 C130,188 225,120 320,12 Z" fill={accentColor} />
          </svg>
        </>
      )}

      {/* Layout 2: Classic Ornamental Academic Frame */}
      {!backgroundImageUrl && layoutStyle === 'classic_frame' && (
        <>
          <div className="absolute inset-3 rounded-sm pointer-events-none" style={{ border: `4px double ${primaryColor}` }} />
          <div className="absolute inset-5 rounded-sm pointer-events-none" style={{ border: `1.5px solid ${accentColor}` }} />
          {[
            'top-4 left-4',
            'top-4 right-4',
            'bottom-4 left-4',
            'bottom-4 right-4',
          ].map((pos) => (
            <span
              key={pos}
              className={`absolute ${pos} w-4 h-4 rotate-45 pointer-events-none`}
              style={{ backgroundColor: accentColor, border: `2px solid ${primaryColor}` }}
            />
          ))}
        </>
      )}

      {/* Layout 3: Modern Minimal Accent Bar */}
      {!backgroundImageUrl && layoutStyle === 'modern_minimal' && (
        <>
          <div className="absolute top-0 bottom-0 left-0 w-5 pointer-events-none" style={{ backgroundColor: primaryColor }} />
          <div className="absolute top-0 bottom-0 left-5 w-1.5 pointer-events-none" style={{ backgroundColor: accentColor }} />
          <div className="absolute top-0 left-6 right-0 h-1.5 pointer-events-none" style={{ backgroundColor: `${primaryColor}18` }} />
        </>
      )}

      {/* Layout 4: Custom Uploaded Frame Overlay (PNG / SVG / JPG) */}
      {layoutStyle === 'custom_frame' && frameImageUrl && (
        <img
          src={resolveMediaUrl(frameImageUrl)}
          alt=""
          className="absolute inset-0 w-full h-full object-fill pointer-events-none z-[5]"
        />
      )}

      {/* Certificate ID & Verify Code */}
      {showVerifyCode && (
        <div className={`absolute z-20 ${verifyPosCls}`}>
          <div
            className="inline-flex flex-col items-end bg-white/90 rounded-lg px-2.5 py-1 shadow-xs"
            style={{ border: `1px solid ${accentColor}` }}
          >
            <span className="font-mono text-[10px] font-bold tracking-wide" style={{ color: primaryColor }}>
              ID: {certificateCode}
            </span>
            <span className="font-mono text-[8.5px] text-slate-500">
              Verify: {verificationCode}
            </span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div
        className={`relative z-10 h-full flex flex-col items-center justify-between text-center ${gapCls}`}
        style={{
          paddingTop: `${padTop}px`,
          paddingRight: `${padRight}px`,
          paddingBottom: `${padBottom}px`,
          paddingLeft: `${padLeft}px`,
          transform: scaleFactor !== 1 ? `scale(${scaleFactor})` : undefined,
          transformOrigin: 'center center',
        }}
      >
        {/* Header: School Logo + Name + Tagline */}
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-3">
            {showLogo && (
              logoUrl ? (
                <img
                  src={resolveMediaUrl(logoUrl)}
                  alt={schoolNameEn}
                  className="w-12 h-12 object-contain rounded-xl bg-white p-1 border border-slate-200 shadow-sm"
                />
              ) : (
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center shadow-sm border"
                  style={{ backgroundColor: primaryColor, color: accentColor, borderColor: accentColor }}
                >
                  <Award className="w-7 h-7" />
                </div>
              )
            )}
            <div className={showLogo ? 'text-left' : 'text-center'}>
              <div className="text-lg font-black tracking-tight leading-tight" style={{ color: primaryColor }}>
                {schoolNameEn}
              </div>
              {schoolNameKm && (
                <div className="text-[11px] font-bold font-khmer opacity-85" style={{ color: primaryColor }}>
                  {schoolNameKm}
                </div>
              )}
            </div>
          </div>
          {showTagline && tagline && (
            <div className="mt-1.5 flex items-center gap-3 w-64">
              <span className="h-[1px] flex-1" style={{ background: `linear-gradient(to right, transparent, ${accentColor})` }} />
              <span className="text-[10px] font-semibold italic whitespace-nowrap opacity-80" style={{ color: primaryColor }}>
                {tagline}
              </span>
              <span className="h-[1px] flex-1" style={{ background: `linear-gradient(to left, transparent, ${accentColor})` }} />
            </div>
          )}
        </div>

        {/* Title */}
        <div className="space-y-0.5">
          <div>
            <h1 className={`text-3xl sm:text-4xl leading-none ${fontPair.title}`} style={{ color: primaryColor }}>
              {titleEn}
            </h1>
            {titleKm && (
              <p className="text-sm sm:text-base font-bold font-khmer mt-1 opacity-90" style={{ color: primaryColor }}>
                {titleKm}
              </p>
            )}
          </div>
          {introText && <p className="text-xs italic text-slate-600 pt-0.5">{introText}</p>}
        </div>

        {/* Student Name */}
        <div className="w-full max-w-2xl">
          <div className={`text-3xl sm:text-4xl tracking-wide ${fontPair.name}`} style={{ color: primaryColor }}>
            {studentNameEn}
          </div>
          {showKmName && (
            <div className="text-base font-bold font-khmer mt-0.5 opacity-90" style={{ color: primaryColor }}>
              {studentNameKm}
            </div>
          )}
          <div className="mt-1.5 mx-auto w-3/4 flex items-center gap-2">
            <span className="h-[1px] flex-1" style={{ background: `linear-gradient(to right, transparent, ${accentColor})` }} />
            <span className="w-2 h-2 rotate-45" style={{ backgroundColor: accentColor }} />
            <span className="h-[1px] flex-1" style={{ background: `linear-gradient(to left, transparent, ${accentColor})` }} />
          </div>
        </div>

        {/* Course / Subject Ribbon Banner */}
        <div className="space-y-2 w-full max-w-xl">
          {completionText && <p className="text-xs text-slate-700 font-medium">{completionText}</p>}
          <div
            className="relative mx-auto inline-flex items-center justify-center gap-2.5 px-8 py-2 rounded-full text-white font-extrabold text-lg shadow-md"
            style={{
              background: `linear-gradient(135deg, ${primaryColor} 0%, ${primaryColor}dd 55%, ${primaryColor} 100%)`,
              border: `2px solid ${accentColor}`,
            }}
          >
            {coursePrefix && (
              <span className="font-mono text-base" style={{ color: accentColor }}>{coursePrefix}</span>
            )}
            <span>{courseLabel}</span>
          </div>
          <div className="space-y-0.5">
            {descriptionEn && (
              <p className="text-[11px] text-slate-600 max-w-lg mx-auto leading-relaxed">
                {descriptionEn}
              </p>
            )}
            {descriptionKm && (
              <p className="text-[10px] text-slate-500 font-khmer">{descriptionKm}</p>
            )}
          </div>
          <p className="text-[11px] font-semibold text-slate-700">
            Given this <span className="font-bold" style={{ color: primaryColor }}>{issueDateText}</span>
            {sessionsCount > 0 ? ` • ${sessionsCount} Sessions` : ''}
          </p>
        </div>

        {/* Footer: Seal + Signatory (supports sealPosition & dualSignatory) */}
        {(() => {
          const sealNode = showSeal ? (
            <div className="relative flex flex-col items-center">
              <div className="relative w-20 h-20 z-10 flex items-center justify-center">
                <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full drop-shadow-md">
                  <defs>
                    <radialGradient id="sealGoldOuterShared" cx="35%" cy="30%" r="70%">
                      <stop offset="0%" stopColor="#fff3b0" />
                      <stop offset="45%" stopColor={accentColor} />
                      <stop offset="100%" stopColor="#8f6510" />
                    </radialGradient>
                    <radialGradient id="sealGoldInnerShared" cx="40%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#ffe694" />
                      <stop offset="70%" stopColor={accentColor} />
                      <stop offset="100%" stopColor="#a07419" />
                    </radialGradient>
                  </defs>
                  <path
                    d="M60,4 L67,12 L77,7 L82,17 L93,15 L95,26 L106,27 L104,38 L114,43 L109,53 L116,60 L109,67 L114,77 L104,82 L106,93 L95,95 L93,106 L82,104 L77,114 L67,109 L60,116 L53,109 L43,114 L38,104 L27,106 L25,95 L14,93 L16,82 L6,77 L11,67 L4,60 L11,53 L6,43 L16,38 L14,27 L25,26 L27,15 L38,17 L43,7 L53,12 Z"
                    fill="url(#sealGoldOuterShared)"
                    stroke="#8f6510"
                    strokeWidth="1"
                  />
                  <circle cx="60" cy="60" r="41" fill="url(#sealGoldInnerShared)" stroke="#fff3b0" strokeWidth="1.5" />
                  <circle cx="60" cy="60" r="36" fill="none" stroke="#8f6510" strokeWidth="0.8" strokeDasharray="2 2" />
                </svg>
                <div className="relative z-10 flex flex-col items-center justify-center text-center px-2.5">
                  {logoUrl && showLogo ? (
                    <img src={resolveMediaUrl(logoUrl)} alt="" className="w-5 h-5 object-contain rounded-full bg-white p-0.5 shadow-xs mb-0.5 border border-[#8f6510]/30" />
                  ) : (
                    <Award className="w-4 h-4 mb-0.5" style={{ color: primaryColor }} />
                  )}
                  <span className="text-[6px] font-black uppercase leading-[1.1] tracking-tight line-clamp-2 max-w-[54px]" style={{ color: primaryColor }}>
                    {schoolNameEn}
                  </span>
                  <span className="text-[6px] mt-0.5 tracking-widest" style={{ color: primaryColor }}>★★★</span>
                </div>
              </div>
              <div className="-mt-3.5 flex gap-1">
                <svg viewBox="0 0 28 38" className="w-4 h-7 -rotate-12 drop-shadow-sm">
                  <polygon points="0,0 28,0 28,38 14,28 0,38" fill={primaryColor} />
                  <polygon points="3,0 25,0 25,33 14,24 3,33" fill="none" stroke={accentColor} strokeWidth="1" opacity="0.65" />
                </svg>
                <svg viewBox="0 0 28 38" className="w-4 h-7 rotate-12 drop-shadow-sm">
                  <polygon points="0,0 28,0 28,38 14,28 0,38" fill={primaryColor} />
                  <polygon points="3,0 25,0 25,33 14,24 3,33" fill="none" stroke={accentColor} strokeWidth="1" opacity="0.65" />
                </svg>
              </div>
            </div>
          ) : null;

          const sig1Node = (
            <div className="flex flex-col items-center">
              {signatureImageUrl ? (
                <img src={resolveMediaUrl(signatureImageUrl)} alt="Signature" className="h-8 object-contain mb-0.5" />
              ) : (
                <div className="text-xs leading-none mb-0.5" style={{ color: accentColor }}>★</div>
              )}
              <div className="w-60 border-t pt-1" style={{ borderColor: primaryColor }}>
                <div className="text-xs font-extrabold" style={{ color: primaryColor }}>
                  {signatoryName}
                </div>
                <div className="text-[9.5px] font-medium text-slate-600 leading-snug">
                  {signatoryTitle}, {schoolNameEn}
                </div>
              </div>
            </div>
          );

          const sig2Node = (
            <div className="flex flex-col items-center">
              {signature2ImageUrl ? (
                <img src={resolveMediaUrl(signature2ImageUrl)} alt="Co-Signature" className="h-8 object-contain mb-0.5" />
              ) : (
                <div className="text-xs leading-none mb-0.5" style={{ color: accentColor }}>★</div>
              )}
              <div className="w-44 border-t pt-1" style={{ borderColor: primaryColor }}>
                <div className="text-xs font-extrabold" style={{ color: primaryColor }}>
                  {signatory2Name}
                </div>
                <div className="text-[9.5px] font-medium text-slate-600">
                  {signatory2Title}
                </div>
              </div>
            </div>
          );

          if (dualSignatory) {
            return (
              <div className="w-full grid grid-cols-3 items-end gap-2">
                <div className="flex justify-center">{sig1Node}</div>
                <div className="flex justify-center -mb-1">{sealNode}</div>
                <div className="flex justify-center">{sig2Node}</div>
              </div>
            );
          }

          if (sealPosition === 'center') {
            return (
              <div className="w-full grid grid-cols-3 items-end">
                <div className="flex justify-start">{sig1Node}</div>
                <div className="flex justify-center -mb-1">{sealNode}</div>
                <div />
              </div>
            );
          }

          if (sealPosition === 'right') {
            return (
              <div className="w-full grid grid-cols-3 items-end">
                <div />
                <div className="flex justify-center">{sig1Node}</div>
                <div className="flex justify-end pr-2 -mb-1">{sealNode}</div>
              </div>
            );
          }

          return (
            <div className="w-full grid grid-cols-3 items-end">
              <div className="flex justify-start pl-2 -mb-1">{sealNode}</div>
              <div className="flex justify-center">{sig1Node}</div>
              <div />
            </div>
          );
        })()}
      </div>
    </div>
  );
}

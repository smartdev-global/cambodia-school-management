'use client';

export function BilingualInput({
  label,
  value = { km: '', en: '' },
  onChange,
  multiline = false,
  required = false,
  showError = false,
  placeholderEn = '',
  placeholderKm = '',
}) {
  const safeVal = value || { km: '', en: '' };
  const enInvalid = required && showError && !String(safeVal.en || '').trim();
  const kmInvalid = required && showError && !String(safeVal.km || '').trim();

  const handle = (locale, next) => {
    onChange({ ...safeVal, [locale]: next });
  };

  const cls = (invalid, extra = '') =>
    `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${extra} ${
      invalid
        ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200'
        : 'border-slate-300 focus:ring-[#1d6ef5]'
    }`;

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-slate-700">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <span className="block text-[11px] font-medium text-slate-500 mb-1">
            English (EN) {required && <span className="text-rose-500">*</span>}
          </span>
          {multiline ? (
            <textarea
              rows={3}
              required={required}
              value={safeVal.en || ''}
              onChange={(e) => handle('en', e.target.value)}
              placeholder={placeholderEn}
              className={cls(enInvalid)}
            />
          ) : (
            <input
              type="text"
              required={required}
              value={safeVal.en || ''}
              onChange={(e) => handle('en', e.target.value)}
              placeholder={placeholderEn}
              className={cls(enInvalid)}
            />
          )}
          {enInvalid && <p className="text-[11px] font-medium text-rose-600 mt-1">English {label.toLowerCase()} is required</p>}
        </div>
        <div>
          <span className="block text-[11px] font-medium text-slate-500 mb-1">
            ភាសាខ្មែរ (KM) {required && <span className="text-rose-500">*</span>}
          </span>
          {multiline ? (
            <textarea
              rows={3}
              required={required}
              value={safeVal.km || ''}
              onChange={(e) => handle('km', e.target.value)}
              placeholder={placeholderKm}
              className={cls(kmInvalid, 'font-khmer')}
            />
          ) : (
            <input
              type="text"
              required={required}
              value={safeVal.km || ''}
              onChange={(e) => handle('km', e.target.value)}
              placeholder={placeholderKm}
              className={cls(kmInvalid, 'font-khmer')}
            />
          )}
          {kmInvalid && <p className="text-[11px] font-medium text-rose-600 mt-1">Khmer {label.toLowerCase()} is required</p>}
        </div>
      </div>
    </div>
  );
}

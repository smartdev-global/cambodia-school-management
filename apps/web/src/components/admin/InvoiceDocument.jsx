'use client';

import { resolveMediaUrl } from '@/lib/api';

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

/**
 * Official Bilingual Khmer/English Tuition Receipt & Invoice matching the school's PDF form.
 */
export function InvoiceDocument({
  mode = 'invoice', // 'invoice' | 'receipt'
  invoice,
  school = {},
  editableNote = false,
  noteValue = '',
  onNoteChange,
  onSaveNote,
  savingNote = false,
  noteDirty = false,
}) {
  const isReceipt = mode === 'receipt';
  const latestPayment = (invoice?.payments || [])[invoice?.payments?.length - 1];
  const docNo = isReceipt
    ? latestPayment?.referenceNo || invoice?.invoiceCode || '—'
    : invoice?.invoiceCode || '—';
  const docDate = isReceipt ? latestPayment?.paidAt || invoice?.dueDate : invoice?.dueDate;

  const rawItems = invoice?.items?.length > 0
    ? invoice.items
    : [{ label: `Monthly Tuition (${invoice?.billingMonth || ''})`, amountUsd: invoice?.subtotalUsd || invoice?.totalUsd || 0 }];

  // Always show at least 4 rows like the official PDF form
  const paddedRows = [...rawItems];
  while (paddedRows.length < 4) {
    paddedRows.push(null);
  }

  const nameKm = school.nameKm || 'សាលារ៉ូបូតិច អេខាដេមី';
  const nameEn = school.nameEn || 'RoboTech Academy';
  const addressKm = cleanAddress(school.addressKm || '');
  const addressEn = cleanAddress(school.address || '');
  const phone = school.phone || '';
  const vattin = school.vattin || '';

  return (
    <div
      style={{ backgroundColor: '#ffffff', color: '#000000' }}
      className="w-full p-8 font-sans leading-snug"
    >
      {/* Top Header: Logo left + Centered KM/EN School Name */}
      <div className="relative flex items-center justify-center mb-5 min-h-[76px]">
        {school.logoUrl && (
          <img
            src={resolveMediaUrl(school.logoUrl)}
            alt={nameEn}
            className="absolute left-0 top-1/2 -translate-y-1/2 w-[74px] h-[74px] object-contain"
          />
        )}
        <div className="text-center px-20">
          <div className="font-khmer font-extrabold text-[22px] leading-tight text-black">
            {nameKm}
          </div>
          <div className="font-serif text-[16px] text-black mt-1">
            {nameEn}
          </div>
        </div>
      </div>

      {/* School Registration & Contact Details */}
      <div className="space-y-1 text-[12px] text-black mb-3">
        {vattin && (
          <div className="font-khmer">
            លេខអត្តសញ្ញាណកម្ម អតប(VATTIN): <span className="font-sans">{vattin}</span>
          </div>
        )}
        {addressKm && (
          <div className="font-khmer">អាសយដ្ឋាន៖ {addressKm}</div>
        )}
        {addressEn && (
          <div>Address: {addressEn}</div>
        )}
        {phone && (
          <div className="font-khmer">
            លេខទូរសព្ទ: <span className="font-sans">{phone}</span>
          </div>
        )}
      </div>

      {/* Centered Document Title */}
      <div className="text-center my-4">
        <div className="font-khmer font-extrabold text-[19px] text-black leading-tight">
          {isReceipt ? 'វិក្កយបត្រ' : 'វិក្កយបត្រ'}
        </div>
        <div className="font-serif font-bold text-[13px] tracking-wider uppercase text-black mt-0.5">
          {isReceipt ? 'RECEIPT' : 'INVOICE'}
        </div>
      </div>

      {/* Customer / Student Info (Dotted classic layout) */}
      <div className="mb-4 text-[12px] text-black space-y-2">
        <div className="font-khmer font-extrabold text-[14px]">
          អតិថិជន<span className="font-serif font-normal text-[12px]">/Customer</span>
        </div>

        <div className="grid grid-cols-12 gap-x-4 gap-y-2 items-baseline">
          <div className="col-span-7 font-khmer">
            ព័ត៌មានសិស្ស / <span className="font-serif">Student Information</span>
          </div>
          <div className="col-span-5 flex items-baseline gap-1">
            <span className="font-khmer whitespace-nowrap">
              លេខរៀងវិក្កយបត្រ / <span className="font-serif">Invoice N°:</span>
            </span>
            <span className="flex-1 border-b border-dotted border-black px-1 font-mono font-bold text-[11px] truncate">
              {docNo}
            </span>
          </div>

          <div className="col-span-7 flex items-baseline gap-1">
            <span className="font-khmer whitespace-nowrap">
              ឈ្មោះសិស្ស / <span className="font-serif">Student&apos;s Name:</span>
            </span>
            <span className="flex-1 border-b border-dotted border-black px-1 font-bold truncate">
              {(() => {
                const en = String(invoice?.studentId?.fullNameEn || '').trim();
                const km = String(invoice?.studentId?.fullNameKm || '').trim();
                if (km && en && km.toLowerCase() !== en.toLowerCase()) return `${en} (${km})`;
                return en || km || '';
              })()}
            </span>
          </div>
          <div className="col-span-5 flex items-baseline gap-1">
            <span className="font-khmer whitespace-nowrap">
              កាលបរិច្ឆេទ / <span className="font-serif">Date:</span>
            </span>
            <span className="flex-1 border-b border-dotted border-black px-1 font-semibold">
              {docDate || invoice?.billingMonth || ''}
            </span>
          </div>

          <div className="col-span-7 flex items-baseline gap-1">
            <span className="font-khmer whitespace-nowrap">
              លេខទូរសព្ទ / <span className="font-serif">Telephone N°:</span>
            </span>
            <span className="flex-1 border-b border-dotted border-black px-1 font-semibold">
              {invoice?.studentId?.phone || ''}
            </span>
          </div>
        </div>
      </div>

      {/* Exact 5-Column Official Bordered Table */}
      <table className="w-full border-collapse border border-black text-[11.5px] text-black">
        <thead>
          <tr>
            <th className="border border-black py-2 px-1.5 w-[44px] text-center align-top">
              <div className="font-khmer font-bold text-[12px]">ល.រ</div>
              <div className="font-serif font-normal text-[10.5px]">No</div>
            </th>
            <th className="border border-black py-2 px-2 text-left align-top">
              <div className="font-khmer font-bold text-[12px]">កម្មវិធីសិក្សា</div>
              <div className="font-serif font-normal text-[10.5px]">Learning Program</div>
            </th>
            <th className="border border-black py-2 px-2 w-[112px] text-left align-top">
              <div className="font-khmer font-bold text-[12px]">តម្លៃប្រចាំខែ</div>
              <div className="font-serif font-normal text-[10.5px]">Monthly Fee</div>
            </th>
            <th className="border border-black py-2 px-2 w-[108px] text-left align-top">
              <div className="font-khmer font-bold text-[12px]">តម្លៃជាវគ្គ</div>
              <div className="font-serif font-normal text-[10.5px]">Course Fee</div>
            </th>
            <th className="border border-black py-2 px-2 w-[116px] text-left align-top">
              <div className="font-khmer font-bold text-[12px]">តម្លៃប្រចាំឆមាស</div>
              <div className="font-serif font-normal text-[10.5px]">Semester Fee</div>
            </th>
          </tr>
        </thead>
        <tbody>
          {paddedRows.map((item, idx) => {
            const ft = item?.feeType || 'monthly';
            return (
              <tr key={idx} className="h-[34px]">
                <td className="border border-black px-1.5 text-center font-serif">{idx + 1}</td>
                <td className="border border-black px-2 font-medium">
                  {item ? item.label : ''}
                </td>
                <td className="border border-black px-2 text-right font-semibold">
                  {item && (ft === 'monthly' || ft === 'other') ? fmtMoney(item.amountUsd) : ''}
                </td>
                <td className="border border-black px-2 text-right font-semibold">
                  {item && ft === 'course' ? fmtMoney(item.amountUsd) : ''}
                </td>
                <td className="border border-black px-2 text-right font-semibold">
                  {item && ft === 'semester' ? fmtMoney(item.amountUsd) : ''}
                </td>
              </tr>
            );
          })}

          {/* Merged Policy Notes Cell + Right 4-Row Summary */}
          <tr>
            <td colSpan={3} rowSpan={4} className="border border-black p-2.5 align-top text-[11.5px] leading-relaxed">
              <div className="font-khmer space-y-1">
                <div>- បង់ប្រាក់ថ្លៃសិក្សាហើយមិនអាចស្នើសុំជាថវិកាវិញឡើយបើមានករណីសុំឈប់មុនកាលកំណត់ណាមួយ</div>
                <div>- តម្រូវឱ្យបង់ប្រាក់ដែលនៅសល់មុនចូលសិក្សា</div>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-khmer font-bold">កំណត់សម្គាល់:</span>{' '}
                  <span className="font-serif font-bold text-[11px]">Note</span>
                </div>
                {editableNote && noteDirty && (
                  <button
                    type="button"
                    onClick={onSaveNote}
                    disabled={savingNote}
                    className="no-print print:hidden px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold hover:bg-slate-700 cursor-pointer disabled:opacity-50"
                  >
                    {savingNote ? 'Saving...' : 'Save Note'}
                  </button>
                )}
              </div>
              {editableNote ? (
                <>
                  <textarea
                    rows={2}
                    value={noteValue}
                    onChange={(e) => onNoteChange?.(e.target.value)}
                    placeholder="Write note here..."
                    className="no-print print:hidden mt-1 w-full bg-transparent border border-dashed border-slate-400 focus:border-black rounded px-1.5 py-1 text-[11.5px] font-khmer text-black outline-none resize-none leading-relaxed"
                  />
                  {noteValue ? (
                    <div className="hidden print:block mt-1 text-[11.5px] font-khmer text-black whitespace-pre-wrap leading-relaxed">
                      {noteValue}
                    </div>
                  ) : null}
                </>
              ) : invoice?.notes ? (
                <div className="mt-1 text-[11.5px] font-khmer text-black whitespace-pre-wrap leading-relaxed">
                  {invoice.notes}
                </div>
              ) : (
                <div className="mt-1.5 border-b border-dotted border-black/40 h-5" />
              )}
            </td>
            <td className="border border-black py-1.5 px-2 text-center">
              <div className="font-khmer font-bold text-[11.5px]">តម្លៃសរុប</div>
              <div className="font-serif font-bold text-[10px]">Sub Total</div>
            </td>
            <td className="border border-black py-1.5 px-2 text-right font-bold">
              {fmtMoney(invoice?.subtotalUsd || invoice?.totalUsd || 0)}
            </td>
          </tr>
          <tr>
            <td className="border border-black py-1.5 px-2 text-center">
              <div className="font-khmer font-bold text-[11.5px]">តម្លៃកក់មុន</div>
              <div className="font-serif font-bold text-[10px]">Deposit</div>
            </td>
            <td className="border border-black py-1.5 px-2 text-right font-bold">
              {invoice?.paidUsd > 0 ? fmtMoney(invoice.paidUsd) : ''}
            </td>
          </tr>
          <tr>
            <td className="border border-black py-1.5 px-2 text-center">
              <div className="font-khmer font-bold text-[11.5px]">បញ្ចុះតម្លៃ</div>
              <div className="font-serif font-bold text-[10px]">Discount</div>
            </td>
            <td className="border border-black py-1.5 px-2 text-right font-bold">
              {invoice?.discountUsd > 0 ? fmtMoney(invoice.discountUsd) : ''}
            </td>
          </tr>
          <tr>
            <td className="border border-black py-1.5 px-2 text-center">
              <div className="font-khmer font-bold text-[11.5px]">តម្លៃបង់សរុប</div>
              <div className="font-serif font-bold text-[9.5px]">Total (VAT included)</div>
            </td>
            <td className="border border-black py-1.5 px-2 text-right font-extrabold text-[12.5px]">
              {fmtMoney(
                isReceipt
                  ? (invoice?.paidUsd > 0 ? invoice.paidUsd : invoice?.totalUsd || 0)
                  : (invoice?.balanceUsd !== undefined ? invoice.balanceUsd : invoice?.totalUsd || 0)
              )}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Dual Signature Footer */}
      <div className="flex justify-between items-end mt-16 px-4 text-[12px] text-black">
        <div className="w-[210px] text-center">
          <div className="border-b border-dotted border-black mb-2 h-8" />
          <div className="font-khmer">ហត្ថលេខាអតិថិជន</div>
          <div className="font-serif text-[11px]">Customer&apos;s Signature</div>
        </div>
        <div className="w-[210px] text-center">
          <div className="border-b border-dotted border-black mb-2 h-8" />
          <div className="font-khmer">ហត្ថលេខាអ្នកទទួល</div>
          <div className="font-serif text-[11px]">Receiver&apos;s Signature</div>
        </div>
      </div>
    </div>
  );
}

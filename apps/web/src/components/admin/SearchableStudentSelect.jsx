'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { Search, ChevronDown, X, Check } from 'lucide-react';

function getItemCode(item, isTeacher) {
  return isTeacher ? item.staffCode || '' : item.studentCode || '';
}

function getItemNameEn(item, isTeacher) {
  if (isTeacher) return item.fullName?.en || item.fullName?.km || item.staffCode || '';
  return item.fullNameEn || item.fullNameKm || item.studentCode || '';
}

function getItemNameKm(item, isTeacher) {
  if (isTeacher) return item.fullName?.km || '';
  return item.fullNameKm || '';
}

function getItemSub(item, isTeacher) {
  if (isTeacher) return item.position?.en || item.department || '';
  return item.gradeId?.name?.en || item.gradeLevel || '';
}

export function SearchableStudentSelect({
  items = [],
  value = '',
  onChange,
  multiple = false,
  isTeacher = false,
  placeholder,
  searchPlaceholder,
  error = false,
  enrolledIds = null,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setQuery('');
    }
  }, [open]);

  const selectedIds = useMemo(() => {
    if (!multiple) return [];
    return Array.isArray(value) ? value.map(String) : [];
  }, [multiple, value]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const selected = useMemo(
    () => (multiple ? null : items.find((item) => String(item._id) === String(value)) || null),
    [items, value, multiple]
  );

  const selectedItems = useMemo(
    () => (multiple ? items.filter((item) => selectedSet.has(String(item._id))) : []),
    [items, selectedSet, multiple]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [
        getItemCode(item, isTeacher),
        getItemNameEn(item, isTeacher),
        getItemNameKm(item, isTeacher),
        getItemSub(item, isTeacher),
        item.guardianPhone,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [items, query, isTeacher]);

  const defaultPlaceholder =
    placeholder ||
    (isTeacher
      ? multiple ? '-- Select Teacher(s) --' : '-- Select Teacher / Staff --'
      : multiple ? '-- Select Student(s) --' : '-- Select Student --');
  const defaultSearchPlaceholder =
    searchPlaceholder || (isTeacher ? 'Search name or Staff ID...' : 'Search name or Student ID...');

  const toggleMulti = (id) => {
    const sid = String(id);
    const next = selectedSet.has(sid)
      ? selectedIds.filter((x) => x !== sid)
      : [...selectedIds, sid];
    onChange(next);
  };

  const allFilteredSelected =
    multiple && filtered.length > 0 && filtered.every((it) => selectedSet.has(String(it._id)));

  const toggleSelectAllFiltered = () => {
    if (!multiple) return;
    if (allFilteredSelected) {
      const filteredSet = new Set(filtered.map((it) => String(it._id)));
      onChange(selectedIds.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set(selectedIds);
      filtered.forEach((it) => merged.add(String(it._id)));
      onChange(Array.from(merged));
    }
  };

  const hasSelection = multiple ? selectedItems.length > 0 : Boolean(selected);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full rounded-lg border px-2.5 py-2 text-xs bg-white flex items-center justify-between gap-2 text-left transition cursor-pointer ${
          error ? 'border-rose-500 ring-1 ring-rose-200' : open ? 'border-[#0a2558] ring-2 ring-[#0a2558]/15' : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        {multiple ? (
          selectedItems.length === 0 ? (
            <span className="text-slate-400 truncate">{defaultPlaceholder}</span>
          ) : selectedItems.length === 1 ? (
            <span className="truncate font-semibold text-slate-900">
              {getItemNameEn(selectedItems[0], isTeacher)}{' '}
              <span className="font-mono text-slate-500 font-normal">({getItemCode(selectedItems[0], isTeacher)})</span>
            </span>
          ) : (
            <span className="truncate font-semibold text-[#0a2558]">
              {selectedItems.length} {isTeacher ? 'teachers' : 'students'} selected
            </span>
          )
        ) : selected ? (
          <span className="truncate font-semibold text-slate-900">
            {getItemNameEn(selected, isTeacher)}{' '}
            <span className="font-mono text-slate-500 font-normal">({getItemCode(selected, isTeacher)})</span>
          </span>
        ) : (
          <span className="text-slate-400 truncate">{defaultPlaceholder}</span>
        )}
        <span className="flex items-center gap-1 shrink-0">
          {hasSelection && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange(multiple ? [] : '');
              }}
              className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {multiple && selectedItems.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {selectedItems.map((it) => (
            <span
              key={it._id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#0a2558] text-[10.5px] font-semibold"
            >
              <span className="truncate max-w-[140px]">{getItemNameEn(it, isTeacher)}</span>
              <button
                type="button"
                onClick={() => toggleMulti(it._id)}
                className="text-slate-400 hover:text-rose-600 cursor-pointer"
                aria-label={`Remove ${getItemNameEn(it, isTeacher)}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute left-0 right-0 mt-1 z-50 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 bg-slate-50/80 space-y-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={defaultSearchPlaceholder}
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2.5 py-1.5 text-xs focus:outline-none focus:border-[#0a2558]"
              />
            </div>
            {multiple && filtered.length > 0 && (
              <div className="flex items-center justify-between px-1 text-[11px]">
                <button
                  type="button"
                  onClick={toggleSelectAllFiltered}
                  className="font-bold text-[#1d6ef5] hover:underline cursor-pointer"
                >
                  {allFilteredSelected ? 'Unselect All' : `Select All (${filtered.length})`}
                </button>
                {selectedItems.length > 0 && (
                  <span className="text-slate-500 font-semibold">{selectedItems.length} selected</span>
                )}
              </div>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-slate-50">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-slate-400">
                No matching {isTeacher ? 'teachers' : 'students'} found
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected = multiple
                  ? selectedSet.has(String(item._id))
                  : String(item._id) === String(value);
                const code = getItemCode(item, isTeacher);
                const nameEn = getItemNameEn(item, isTeacher);
                const nameKm = getItemNameKm(item, isTeacher);
                const sub = getItemSub(item, isTeacher);
                const isEnrolled = enrolledIds ? enrolledIds.has(String(item._id)) : false;
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => {
                      if (multiple) {
                        toggleMulti(item._id);
                      } else {
                        onChange(item._id);
                        setOpen(false);
                      }
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                      isSelected ? 'bg-blue-50 text-[#0a2558]' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {multiple && (
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ${
                            isSelected
                              ? 'bg-[#0a2558] border-[#0a2558] text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {nameEn}
                          {nameKm && nameKm !== nameEn && (
                            <span className="font-normal text-slate-500 font-khmer ml-1.5">{nameKm}</span>
                          )}
                        </div>
                        <div className="text-[10.5px] font-mono text-slate-500 truncate">
                          {code}
                          {sub ? ` • ${sub}` : ''}
                          {isEnrolled && <span className="text-emerald-600 font-sans font-bold ml-1.5">✓ Enrolled</span>}
                        </div>
                      </div>
                    </div>
                    {!multiple && isSelected && <Check className="w-3.5 h-3.5 text-[#0a2558] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

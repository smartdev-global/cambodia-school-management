/**
 * Excel-safe CSV exporter with UTF-8 BOM (\uFEFF) so Khmer Unicode renders correctly.
 */
function sanitizeCell(val) {
  let str = val === null || val === undefined ? '' : String(val);
  // Prevent CSV formula injection in Excel
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent({ columns, rows }) {
  const header = columns.map((c) => sanitizeCell(c.label)).join(',');
  const lines = rows.map((row) =>
    columns
      .map((c) => {
        const raw = typeof c.value === 'function' ? c.value(row) : row?.[c.key];
        return sanitizeCell(raw);
      })
      .join(',')
  );
  return `\uFEFF${[header, ...lines].join('\r\n')}`;
}

export function downloadCsv({ filename = 'export.csv', columns = [], rows = [] }) {
  if (typeof window === 'undefined') return;
  const content = buildCsvContent({ columns, rows });
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

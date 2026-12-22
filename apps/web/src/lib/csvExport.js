export function downloadCsv(arg1, arg2, arg3) {
  let filename = 'export.csv';
  let headers = [];
  let rows = [];

  if (arg1 && typeof arg1 === 'object' && !Array.isArray(arg1)) {
    filename = arg1.filename || 'export.csv';
    const columns = Array.isArray(arg1.columns) ? arg1.columns : [];
    const rawRows = Array.isArray(arg1.rows) ? arg1.rows : [];
    headers = columns.map((c) => c.label || c.key || '');
    rows = rawRows.map((row) =>
      columns.map((c) => {
        if (typeof c.value === 'function') return c.value(row);
        return row?.[c.key] ?? '';
      })
    );
  } else {
    filename = arg1 || 'export.csv';
    headers = Array.isArray(arg2) ? arg2 : [];
    rows = Array.isArray(arg3) ? arg3 : [];
  }

  const escapeCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  // UTF-8 BOM ensures Khmer Unicode opens cleanly in Microsoft Excel
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

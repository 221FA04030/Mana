/** A spreadsheet runs a cell that starts like a formula, so those get a harmless quote in front. */
const cell = (value) => {
  if (value === null || value === undefined) return '';
  let text = value instanceof Date ? value.toISOString() : String(value);
  if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};
export const csvLine = (values) => `${values.map(cell).join(',')}\r\n`;

/** Starts a download. The mark in front tells spreadsheets that the text is UTF-8 (Telugu, ₹). */
export function startCsv(res, name, columns) {
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${name}.csv"`,
    'Cache-Control': 'no-store',
  });
  res.write(`\uFEFF${csvLine(columns)}`);
}

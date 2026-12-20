function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

const reserved = new Set(["id", "__proto__", "constructor", "prototype"]);

/** Match headers once per file and yield rows in the original creation order. */
export function* crudImportRows(
  text: string,
  columns: readonly { key: string; label: string }[],
): Generator<Record<string, string>> {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 2) return;

  const keys = parseCsvLine(lines[0]).map((header) => {
    const normalized = header.toLowerCase();
    const match = columns.find(
      (column) =>
        column.key.toLowerCase() === normalized || column.label.toLowerCase() === normalized,
    );
    return match ? match.key : header;
  });

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    const payload: Record<string, string> = {};
    keys.forEach((key, index) => {
      if (key && !reserved.has(key)) payload[key] = values[index] ?? "";
    });
    yield payload;
  }
}

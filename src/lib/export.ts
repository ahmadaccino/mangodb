export function resultsToJson(data: unknown): string {
  return JSON.stringify(data, null, 2);
}

export function resultsToCsv(data: unknown): string {
  if (!Array.isArray(data) || data.length === 0) return "";

  // Collect all unique keys across all rows
  const keys = new Set<string>();
  for (const row of data) {
    if (row && typeof row === "object" && !Array.isArray(row)) {
      Object.keys(row).forEach((k) => keys.add(k));
    }
  }

  const headers = Array.from(keys);

  const escapeCsvField = (value: unknown): string => {
    if (value === null || value === undefined) return "";
    const str =
      typeof value === "object" ? JSON.stringify(value) : String(value);
    // Wrap in quotes if contains comma, quote, or newline
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerRow = headers.map(escapeCsvField).join(",");
  const dataRows = data.map((row) => {
    return headers
      .map((key) => {
        const value =
          row && typeof row === "object"
            ? (row as Record<string, unknown>)[key]
            : undefined;
        return escapeCsvField(value);
      })
      .join(",");
  });

  return [headerRow, ...dataRows].join("\n");
}

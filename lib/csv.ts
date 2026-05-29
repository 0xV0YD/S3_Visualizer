export type CsvPreview = {
  columns: string[];
  rows: Record<string, string>[];
  rowCount: number;
  filteredRowCount: number;
  page: number;
  pageSize: number;
  facets: {
    eventTypes: Array<{ value: string; count: number }>;
    venues: Array<{ value: string; count: number }>;
    domains: Array<{ value: string; count: number }>;
  };
  numericColumns: Array<{
    name: string;
    min: number;
    max: number;
    avg: number;
    total: number;
  }>;
};

export type CsvFilters = {
  search?: string;
  eventTypes?: string[];
  venue?: string;
  domain?: string;
};

export function parseCsv(content: string, page = 1, pageSize = 100, filters: CsvFilters = {}): CsvPreview {
  const records = parseRecords(content);

  if (records.length === 0) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      filteredRowCount: 0,
      page,
      pageSize,
      facets: { eventTypes: [], venues: [], domains: [] },
      numericColumns: []
    };
  }

  const columns = records[0].map((column, index) => column.trim() || `Column ${index + 1}`);
  const body = records.slice(1).filter((record) => record.some((value) => value.trim() !== ""));
  const facets = buildFacets(columns, body);
  const filteredBody = body.filter((record) => matchesFilters(columns, record, filters));
  const safePage = Math.max(1, page);
  const safePageSize = Math.min(Math.max(1, pageSize), 100);
  const start = (safePage - 1) * safePageSize;
  const rows = filteredBody.slice(start, start + safePageSize).map((record) =>
    columns.reduce<Record<string, string>>((row, column, index) => {
      row[column] = record[index] ?? "";
      return row;
    }, {})
  );

  return {
    columns,
    rows,
    rowCount: body.length,
    filteredRowCount: filteredBody.length,
    page: safePage,
    pageSize: safePageSize,
    facets,
    numericColumns: summarizeNumericColumns(columns, filteredBody)
  };
}

function matchesFilters(columns: string[], record: string[], filters: CsvFilters) {
  const eventType = getValue(columns, record, ["event_type", "eventType"]);
  const venue = getValue(columns, record, ["venue"]);
  const domain = getValue(columns, record, ["event_domain", "domain"]);
  const search = filters.search?.trim().toLowerCase();

  if (filters.eventTypes?.length && !filters.eventTypes.includes(eventType)) {
    return false;
  }

  if (filters.venue && venue !== filters.venue) {
    return false;
  }

  if (filters.domain && domain !== filters.domain) {
    return false;
  }

  if (search && !record.some((value) => value.toLowerCase().includes(search))) {
    return false;
  }

  return true;
}

function buildFacets(columns: string[], records: string[][]) {
  return {
    eventTypes: countFacet(columns, records, ["event_type", "eventType"]),
    venues: countFacet(columns, records, ["venue"]),
    domains: countFacet(columns, records, ["event_domain", "domain"])
  };
}

function countFacet(columns: string[], records: string[][], names: string[]) {
  const counts = new Map<string, number>();

  records.forEach((record) => {
    const value = getValue(columns, record, names);
    if (value) counts.set(value, (counts.get(value) || 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((left, right) => right.count - left.count || left.value.localeCompare(right.value))
    .slice(0, 80);
}

function getValue(columns: string[], record: string[], names: string[]) {
  const normalizedNames = new Set(names.map(normalizeColumn));
  const index = columns.findIndex((column) => normalizedNames.has(normalizeColumn(column)));
  return index >= 0 ? (record[index] || "").trim() : "";
}

function normalizeColumn(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function summarizeNumericColumns(columns: string[], records: string[][]) {
  return columns
    .map((name, index) => {
      const values = records
        .map((record) => Number(record[index]?.replace(/,/g, "")))
        .filter((value) => Number.isFinite(value));

      if (values.length === 0 || values.length < Math.max(2, records.length * 0.5)) {
        return null;
      }

      const total = values.reduce((sum, value) => sum + value, 0);
      return {
        name,
        min: Math.min(...values),
        max: Math.max(...values),
        avg: total / values.length,
        total
      };
    })
    .filter((column): column is NonNullable<typeof column> => Boolean(column))
    .slice(0, 6);
}

function parseRecords(content: string): string[][] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    const next = content[index + 1];

    if (char === '"' && inQuotes && next === '"') {
      field += '"';
      index += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(field);
      field = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        index += 1;
      }
      row.push(field);
      rows.push(row);
      field = "";
      row = [];
      continue;
    }

    field += char;
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

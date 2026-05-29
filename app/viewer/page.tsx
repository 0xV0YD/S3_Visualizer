"use client";

import {
  ArrowLeft,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Moon,
  RefreshCw,
  Search,
  Sun,
  Table2,
  Zap
} from "lucide-react";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

type CsvPreview = {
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

const refreshInterval = Number(process.env.NEXT_PUBLIC_REFRESH_INTERVAL_MS || 5000);
const pageSize = 100;

export default function ViewerPage() {
  return (
    <Suspense fallback={<main className="appShell">Loading CSV viewer...</main>}>
      <CsvViewer />
    </Suspense>
  );
}

function CsvViewer() {
  const params = useSearchParams();
  const bucket = params.get("bucket") || "";
  const key = params.get("key") || "";
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [csv, setCsv] = useState<CsvPreview | null>(null);
  const [query, setQuery] = useState("");
  const [selectedEventTypes, setSelectedEventTypes] = useState<string[]>([]);
  const [selectedVenue, setSelectedVenue] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastSynced, setLastSynced] = useState<Date | null>(null);

  const loadCsv = useCallback(async () => {
    if (!bucket || !key) return;
    try {
      setError("");
      setLoading(true);
      const searchParams = new URLSearchParams({
        bucket,
        key,
        page: String(page),
        pageSize: String(pageSize)
      });
      if (query.trim()) searchParams.set("search", query.trim());
      if (selectedEventTypes.length) searchParams.set("eventTypes", selectedEventTypes.join(","));
      if (selectedVenue) searchParams.set("venue", selectedVenue);
      if (selectedDomain) searchParams.set("domain", selectedDomain);

      const response = await fetch(
        `/api/csv?${searchParams.toString()}`,
        { cache: "no-store" }
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to read CSV");
      setCsv(payload.csv);
      setLastSynced(new Date());
    } catch (csvError) {
      setError(csvError instanceof Error ? csvError.message : "Unable to read CSV");
    } finally {
      setLoading(false);
    }
  }, [bucket, key, page, query, selectedDomain, selectedEventTypes, selectedVenue]);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("s3-theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("s3-theme", theme);
  }, [theme]);

  useEffect(() => {
    loadCsv();
  }, [loadCsv]);

  useEffect(() => {
    setPage(1);
    setQuery("");
    setSelectedEventTypes([]);
    setSelectedVenue("");
    setSelectedDomain("");
  }, [bucket, key]);

  useEffect(() => {
    setPage(1);
  }, [query, selectedDomain, selectedEventTypes, selectedVenue]);

  useEffect(() => {
    const timer = window.setInterval(loadCsv, refreshInterval);
    return () => window.clearInterval(timer);
  }, [loadCsv]);

  const filteredRows = csv?.rows || [];
  const smartPresets = useMemo(() => getSmartPresets(key), [key]);
  const activeFilterCount =
    selectedEventTypes.length + (selectedVenue ? 1 : 0) + (selectedDomain ? 1 : 0) + (query.trim() ? 1 : 0);

  const totalPages = Math.max(1, Math.ceil((csv?.filteredRowCount || 0) / pageSize));
  const firstRow = csv?.filteredRowCount ? (page - 1) * pageSize + 1 : 0;
  const lastRow = csv?.filteredRowCount ? Math.min(page * pageSize, csv.filteredRowCount) : 0;

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  return (
    <main className="appShell">
      <header className="appHeader viewerHeader">
        <div>
          <Link href="/" className="backLink">
            <ArrowLeft size={17} />
            Overview
          </Link>
          <div className="brandLine">
            <FileSpreadsheet size={16} />
            <span>{bucket}</span>
          </div>
          <h1>{key || "CSV Viewer"}</h1>
          <p>
            {csv
              ? `${formatNumber(csv.filteredRowCount)} shown of ${formatNumber(csv.rowCount)} rows · ${
                  csv.columns.length
                } columns`
              : "Loading CSV data"}
          </p>
        </div>
        <div className="toolbar">
          <span className="syncText">{lastSynced ? `Synced ${formatSyncTime(lastSynced)}` : "Syncing"}</span>
          <button className="iconButton" onClick={loadCsv} aria-label="Refresh data" title="Refresh data">
            <RefreshCw size={18} className={loading ? "spin" : ""} />
          </button>
          <button
            className="iconButton"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle theme"
            title="Toggle theme"
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      {error ? <div className="errorBanner">{error}</div> : null}

      <section className="viewerLayout">
        <aside className="surface insightPanel">
          <div className="sectionHeader">
            <div>
              <h2>Signals</h2>
              <p>Numeric column summaries</p>
            </div>
          </div>
          <div className="metricList">
            {csv?.numericColumns.map((column) => (
              <div className="metricRow" key={column.name}>
                <div>
                  <span>{column.name}</span>
                  <strong>{formatMetric(column.total)}</strong>
                  <small>
                    avg {formatMetric(column.avg)} · max {formatMetric(column.max)}
                  </small>
                </div>
                <MiniBars min={column.min} max={column.max} avg={column.avg} />
              </div>
            ))}
            {!csv?.numericColumns.length ? (
              <div className="emptyState">
                <BarChart3 size={22} />
                Numeric columns will appear here.
              </div>
            ) : null}
          </div>
        </aside>

        <section className="surface csvSurface">
          <div className="sectionHeader fileHeader">
            <div>
              <h2>Rows</h2>
              <p>
                Preview shows 100 rows per page · rows {formatNumber(firstRow)}-{formatNumber(lastRow)} of{" "}
                {formatNumber(csv?.filteredRowCount || 0)}
              </p>
            </div>
            <label className="searchBox">
              <Search size={17} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search all rows" />
            </label>
          </div>

          <div className="filterPanel">
            <div className="presetStrip">
              {smartPresets.map((preset) => (
                <button
                  className={arraysEqual(selectedEventTypes, preset.eventTypes) ? "filterChip active" : "filterChip"}
                  key={preset.label}
                  onClick={() => setSelectedEventTypes(preset.eventTypes)}
                >
                  {preset.label}
                </button>
              ))}
              <button
                className={activeFilterCount === 0 ? "filterChip active" : "filterChip"}
                onClick={() => {
                  setQuery("");
                  setSelectedEventTypes([]);
                  setSelectedVenue("");
                  setSelectedDomain("");
                }}
              >
                All rows
              </button>
            </div>

            <div className="filterGrid">
              <label>
                Event type
                <select
                  value={selectedEventTypes[0] || ""}
                  onChange={(event) => setSelectedEventTypes(event.target.value ? [event.target.value] : [])}
                >
                  <option value="">All event types</option>
                  {csv?.facets.eventTypes.map((facet) => (
                    <option key={facet.value} value={facet.value}>
                      {facet.value} ({formatNumber(facet.count)})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Venue
                <select value={selectedVenue} onChange={(event) => setSelectedVenue(event.target.value)}>
                  <option value="">All venues</option>
                  {csv?.facets.venues.map((facet) => (
                    <option key={facet.value} value={facet.value}>
                      {facet.value} ({formatNumber(facet.count)})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Domain
                <select value={selectedDomain} onChange={(event) => setSelectedDomain(event.target.value)}>
                  <option value="">All domains</option>
                  {csv?.facets.domains.map((facet) => (
                    <option key={facet.value} value={facet.value}>
                      {facet.value} ({formatNumber(facet.count)})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="tableSummary">
            <span>
              <Zap size={16} />
              Auto-refresh every {Math.round(refreshInterval / 1000)}s
            </span>
            <span>
              <Table2 size={16} />
              Filters apply to the whole CSV before pagination
            </span>
            <div className="pager">
              <button
                className="pagerButton"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || loading}
              >
                <ChevronLeft size={16} />
                Previous
              </button>
              <strong>
                Page {formatNumber(page)} of {formatNumber(totalPages)}
              </strong>
              <button
                className="pagerButton"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page >= totalPages || loading}
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="csvTableWrap">
            <table>
              <thead>
                <tr>{csv?.columns.map((column) => <th key={column}>{column}</th>)}</tr>
              </thead>
              <tbody>
                {filteredRows.map((row, index) => (
                  <tr key={`${index}-${Object.values(row).join("-")}`}>
                    {csv?.columns.map((column) => <td key={column}>{row[column]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            {!filteredRows.length ? <div className="emptyTable">No rows to show.</div> : null}
          </div>
        </section>
      </section>
    </main>
  );
}

function getSmartPresets(key: string) {
  const normalized = key.toLowerCase();

  if (normalized.endsWith("/hl/order_lifecycle.csv") || normalized.includes("/hl/order_lifecycle.csv")) {
    return [
      { label: "Quote fills", eventTypes: ["own_fill"] },
      {
        label: "Quote order lifecycle",
        eventTypes: ["order_place_request", "order_place_ack", "order_cancel_request", "order_cancel_ack"]
      }
    ];
  }

  if (normalized.endsWith("/lighter/hedge.csv") || normalized.includes("/lighter/hedge.csv")) {
    return [
      { label: "Hedge fills", eventTypes: ["hedge_fill"] },
      { label: "Hedge failures", eventTypes: ["hedge_failed"] },
      { label: "Hedge sent/ack/fill", eventTypes: ["hedge_order_sent", "hedge_order_ack", "hedge_fill"] }
    ];
  }

  if (normalized.includes("/internal/")) {
    return [
      { label: "Quote decisions", eventTypes: ["quote_decision"] },
      { label: "Hedge decisions", eventTypes: ["hedge_decision"] },
      { label: "Risk state", eventTypes: ["risk_state_update"] },
      { label: "Fair price", eventTypes: ["fair_price_update"] }
    ];
  }

  return [];
}

function arraysEqual(left: string[], right: string[]) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function MiniBars({ min, max, avg }: { min: number; max: number; avg: number }) {
  const values = [min, avg, max];
  const peak = Math.max(...values, 1);
  return (
    <div className="miniBars" aria-hidden="true">
      {values.map((value, index) => (
        <span key={index} style={{ height: `${Math.max(18, (value / peak) * 100)}%` }} />
      ))}
    </div>
  );
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatMetric(value: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function formatSyncTime(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit"
  }).format(value);
}

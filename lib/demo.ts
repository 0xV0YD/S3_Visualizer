import type { CsvPreview } from "./csv";

const now = Date.now();

export const demoBuckets = [
  {
    name: "revenue-stream-prod",
    region: process.env.AWS_REGION || "ap-south-1",
    objectCount: 4,
    csvCount: 3,
    totalSize: 2867200,
    latestModified: new Date(now - 86_000).toISOString()
  },
  {
    name: "ops-telemetry-lake",
    region: process.env.AWS_REGION || "ap-south-1",
    objectCount: 3,
    csvCount: 2,
    totalSize: 1542300,
    latestModified: new Date(now - 184_000).toISOString()
  },
  {
    name: "customer-imports-live",
    region: process.env.AWS_REGION || "ap-south-1",
    objectCount: 5,
    csvCount: 4,
    totalSize: 4328912,
    latestModified: new Date(now - 34_000).toISOString()
  }
];

export const demoObjects = [
  {
    key: "live/orders/today.csv",
    size: 1249280,
    lastModified: new Date(now - 34_000).toISOString(),
    etag: "demo-1",
    isCsv: true
  },
  {
    key: "live/orders/returns.csv",
    size: 438210,
    lastModified: new Date(now - 124_000).toISOString(),
    etag: "demo-2",
    isCsv: true
  },
  {
    key: "exports/customers/latest.csv",
    size: 1032194,
    lastModified: new Date(now - 86_000).toISOString(),
    etag: "demo-3",
    isCsv: true
  },
  {
    key: "manifests/run.json",
    size: 8192,
    lastModified: new Date(now - 264_000).toISOString(),
    etag: "demo-4",
    isCsv: false
  }
];

export const demoCsv: CsvPreview = {
  columns: ["time", "region", "orders", "revenue", "latency_ms", "status"],
  rowCount: 12,
  filteredRowCount: 12,
  page: 1,
  pageSize: 100,
  facets: { eventTypes: [], venues: [], domains: [] },
  rows: [
    { time: "09:00", region: "Mumbai", orders: "148", revenue: "18240", latency_ms: "118", status: "healthy" },
    { time: "09:05", region: "Delhi", orders: "173", revenue: "21980", latency_ms: "121", status: "healthy" },
    { time: "09:10", region: "Bengaluru", orders: "221", revenue: "30990", latency_ms: "109", status: "healthy" },
    { time: "09:15", region: "Pune", orders: "165", revenue: "20110", latency_ms: "133", status: "watch" },
    { time: "09:20", region: "Hyderabad", orders: "196", revenue: "26420", latency_ms: "116", status: "healthy" },
    { time: "09:25", region: "Chennai", orders: "188", revenue: "23850", latency_ms: "112", status: "healthy" },
    { time: "09:30", region: "Mumbai", orders: "247", revenue: "35260", latency_ms: "107", status: "healthy" },
    { time: "09:35", region: "Delhi", orders: "203", revenue: "29740", latency_ms: "126", status: "healthy" },
    { time: "09:40", region: "Bengaluru", orders: "269", revenue: "41320", latency_ms: "103", status: "healthy" },
    { time: "09:45", region: "Pune", orders: "192", revenue: "24110", latency_ms: "137", status: "watch" },
    { time: "09:50", region: "Hyderabad", orders: "226", revenue: "33250", latency_ms: "110", status: "healthy" },
    { time: "09:55", region: "Chennai", orders: "213", revenue: "31480", latency_ms: "114", status: "healthy" }
  ],
  numericColumns: [
    { name: "orders", min: 148, max: 269, avg: 203.4, total: 2441 },
    { name: "revenue", min: 18240, max: 41320, avg: 28729.1, total: 344750 },
    { name: "latency_ms", min: 103, max: 137, avg: 117.1, total: 1406 }
  ]
};

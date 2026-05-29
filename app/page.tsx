"use client";

import {
  Activity,
  ArrowRight,
  Boxes,
  ChevronRight,
  Cloud,
  Database,
  FileSpreadsheet,
  Folder,
  FolderOpen,
  Moon,
  RefreshCw,
  Search,
  Sun
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type BucketSummary = {
  name: string;
  region: string;
  objectCount: number;
  csvCount: number;
  totalSize: number;
  latestModified?: string;
};

type ObjectSummary = {
  key: string;
  size: number;
  lastModified?: string;
  etag?: string;
  isCsv: boolean;
};

type TreeNode = {
  name: string;
  path: string;
  folders: TreeNode[];
  files: ObjectSummary[];
};

const refreshInterval = Number(process.env.NEXT_PUBLIC_REFRESH_INTERVAL_MS || 5000);

export default function Dashboard() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mode, setMode] = useState<"live" | "demo">("demo");
  const [buckets, setBuckets] = useState<BucketSummary[]>([]);
  const [objects, setObjects] = useState<ObjectSummary[]>([]);
  const [selectedBucket, setSelectedBucket] = useState("");
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const initializedBuckets = useRef<Set<string>>(new Set());

  const loadBuckets = useCallback(async () => {
    const response = await fetch("/api/buckets", { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Unable to load buckets");

    setMode(payload.mode);
    setBuckets(payload.buckets);
    setSelectedBucket((current) => current || payload.buckets[0]?.name || "");
    return payload.buckets as BucketSummary[];
  }, []);

  const loadObjects = useCallback(async (bucket: string) => {
    if (!bucket) return [];
    const response = await fetch(`/api/objects?bucket=${encodeURIComponent(bucket)}`, { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Unable to load objects");

    setObjects(payload.objects);
    return payload.objects as ObjectSummary[];
  }, []);

  const refresh = useCallback(async () => {
    try {
      setError("");
      setLoading(true);
      const loadedBuckets = await loadBuckets();
      const bucket = selectedBucket || loadedBuckets[0]?.name || "";
      if (bucket) await loadObjects(bucket);
      setLastSynced(new Date());
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : "Refresh failed");
    } finally {
      setLoading(false);
    }
  }, [loadBuckets, loadObjects, selectedBucket]);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("s3-theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("s3-theme", theme);
  }, [theme]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!selectedBucket) return;
    loadObjects(selectedBucket).catch((objectsError) =>
      setError(objectsError instanceof Error ? objectsError.message : "Unable to load objects")
    );
  }, [loadObjects, selectedBucket]);

  useEffect(() => {
    const timer = window.setInterval(refresh, refreshInterval);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const selectedBucketInfo = buckets.find((bucket) => bucket.name === selectedBucket);
  const csvObjects = objects.filter((object) => object.isCsv);
  const filteredObjects = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return csvObjects;
    return csvObjects.filter((object) => object.key.toLowerCase().includes(needle));
  }, [csvObjects, query]);
  const fileTree = useMemo(() => buildObjectTree(filteredObjects), [filteredObjects]);
  const folderCount = useMemo(() => countFolders(fileTree), [fileTree]);

  useEffect(() => {
    if (!selectedBucket || filteredObjects.length === 0) return;

    const folderPaths = collectFolderPaths(fileTree);
    const searchIsActive = Boolean(query.trim());

    if (searchIsActive) {
      setExpandedFolders(new Set(folderPaths));
      return;
    }

    if (!initializedBuckets.current.has(selectedBucket)) {
      initializedBuckets.current.add(selectedBucket);
      setExpandedFolders(new Set(folderPaths));
      return;
    }

    setExpandedFolders((current) => {
      const validPaths = new Set(folderPaths);
      return new Set(Array.from(current).filter((path) => validPaths.has(path)));
    });
  }, [fileTree, filteredObjects.length, query, selectedBucket]);

  const toggleFolder = useCallback((path: string) => {
    setExpandedFolders((current) => {
      const next = new Set(current);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  }, []);

  const totals = useMemo(
    () => ({
      buckets: buckets.length,
      csv: buckets.reduce((sum, bucket) => sum + bucket.csvCount, 0),
      objects: buckets.reduce((sum, bucket) => sum + bucket.objectCount, 0),
      size: buckets.reduce((sum, bucket) => sum + bucket.totalSize, 0)
    }),
    [buckets]
  );

  return (
    <main className="appShell">
      <header className="appHeader">
        <div>
          <div className="brandLine">
            <Cloud size={16} />
            <span>S3 CSV Visualizer</span>
            <strong className={mode === "live" ? "livePill" : "demoPill"}>
              {mode === "live" ? "Live AWS" : "Demo"}
            </strong>
          </div>
          <h1>Data Lake Overview</h1>
          <p>Monitor buckets, CSV files, sizes, and latest updates in one clean control room.</p>
        </div>
        <div className="toolbar">
          <span className="syncText">{lastSynced ? `Synced ${formatSyncTime(lastSynced)}` : "Syncing"}</span>
          <button className="iconButton" onClick={refresh} aria-label="Refresh data" title="Refresh data">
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

      <section className="statsGrid compactStats">
        <Stat icon={<Boxes size={19} />} label="Buckets" value={formatNumber(totals.buckets)} />
        <Stat icon={<FileSpreadsheet size={19} />} label="CSV files" value={formatNumber(totals.csv)} />
        <Stat icon={<Database size={19} />} label="Objects scanned" value={formatNumber(totals.objects)} />
        <Stat icon={<Activity size={19} />} label="Data footprint" value={formatBytes(totals.size)} />
      </section>

      <section className="overviewGrid">
        <aside className="surface bucketRail">
          <div className="sectionHeader">
            <div>
              <h2>Buckets</h2>
              <p>{buckets.length} available</p>
            </div>
          </div>
          <div className="bucketList">
            {buckets.map((bucket) => (
              <button
                key={bucket.name}
                className={`bucketItem ${bucket.name === selectedBucket ? "selected" : ""}`}
                onClick={() => setSelectedBucket(bucket.name)}
              >
                <span className="bucketName">{bucket.name}</span>
                <span className="bucketMeta">
                  {bucket.csvCount} CSV · {formatBytes(bucket.totalSize)}
                </span>
              </button>
            ))}
          </div>
        </aside>

        <section className="surface fileSurface">
          <div className="sectionHeader fileHeader">
            <div>
              <h2>{selectedBucketInfo?.name || "CSV files"}</h2>
              <p>
                {selectedBucketInfo?.region || "Region"} · {folderCount} folders · {filteredObjects.length} CSV files
              </p>
            </div>
            <label className="searchBox">
              <Search size={17} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search CSV files" />
            </label>
          </div>

          <div className="fileTreeWrap">
            <div className="treeHeader">
              <span>Name</span>
              <span>Size</span>
              <span>Updated</span>
              <span>Open</span>
            </div>
            <div className="treeBody">
              {fileTree.folders.map((folder) => (
                <FolderNode
                  bucket={selectedBucket}
                  expandedFolders={expandedFolders}
                  folder={folder}
                  key={folder.path}
                  level={0}
                  onToggle={toggleFolder}
                />
              ))}
              {fileTree.files.map((file) => (
                <FileNode bucket={selectedBucket} file={file} key={file.key} level={0} />
              ))}
            </div>
            {!filteredObjects.length ? <div className="emptyTable">No CSV files found for this bucket.</div> : null}
          </div>
        </section>
      </section>
    </main>
  );
}

function FolderNode({
  bucket,
  expandedFolders,
  folder,
  level,
  onToggle
}: {
  bucket: string;
  expandedFolders: Set<string>;
  folder: TreeNode;
  level: number;
  onToggle: (path: string) => void;
}) {
  const isExpanded = expandedFolders.has(folder.path);
  const fileCount = countFiles(folder);

  return (
    <>
      <button className="treeRow folderRow" onClick={() => onToggle(folder.path)} type="button">
        <span className="treeName" style={{ paddingLeft: `${level * 22 + 12}px` }}>
          <ChevronRight size={16} className={isExpanded ? "folderChevron open" : "folderChevron"} />
          {isExpanded ? <FolderOpen size={18} /> : <Folder size={18} />}
          <strong>{folder.name}</strong>
          <small>{fileCount} CSV</small>
        </span>
        <span />
        <span />
        <span />
      </button>
      {isExpanded
        ? folder.folders.map((child) => (
            <FolderNode
              bucket={bucket}
              expandedFolders={expandedFolders}
              folder={child}
              key={child.path}
              level={level + 1}
              onToggle={onToggle}
            />
          ))
        : null}
      {isExpanded ? folder.files.map((file) => <FileNode bucket={bucket} file={file} key={file.key} level={level + 1} />) : null}
    </>
  );
}

function FileNode({ bucket, file, level }: { bucket: string; file: ObjectSummary; level: number }) {
  const fileName = file.key.split("/").filter(Boolean).at(-1) || file.key;
  const href = `/viewer?bucket=${encodeURIComponent(bucket)}&key=${encodeURIComponent(file.key)}`;

  return (
    <a
      aria-label={`Open ${file.key}`}
      className="treeRow fileRow clickableFileRow"
      href={href}
    >
      <span className="treeName" style={{ paddingLeft: `${level * 22 + 12}px` }}>
        <span className="treeIndent" />
        <FileSpreadsheet size={18} />
        <strong title={file.key}>{fileName}</strong>
      </span>
      <span>{formatBytes(file.size)}</span>
      <span>{file.lastModified ? timeAgo(file.lastModified) : "No timestamp"}</span>
      <span>
        <span className="openLink" title={`Open ${file.key}`}>
          <ArrowRight size={17} />
        </span>
      </span>
    </a>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="statCard">
      <span className="statIcon">{icon}</span>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function buildObjectTree(objects: ObjectSummary[]): TreeNode {
  const root: TreeNode = { name: "", path: "", folders: [], files: [] };

  objects
    .slice()
    .sort((left, right) => left.key.localeCompare(right.key))
    .forEach((object) => {
      const parts = object.key.split("/").filter(Boolean);
      const fileName = parts.pop();

      if (!fileName) {
        root.files.push(object);
        return;
      }

      let current = root;
      parts.forEach((part) => {
        const path = current.path ? `${current.path}/${part}` : part;
        let folder = current.folders.find((candidate) => candidate.path === path);
        if (!folder) {
          folder = { name: part, path, folders: [], files: [] };
          current.folders.push(folder);
        }
        current = folder;
      });

      current.files.push(object);
    });

  sortTree(root);
  return root;
}

function sortTree(node: TreeNode) {
  node.folders.sort((left, right) => left.name.localeCompare(right.name));
  node.files.sort((left, right) => left.key.localeCompare(right.key));
  node.folders.forEach(sortTree);
}

function collectFolderPaths(node: TreeNode): string[] {
  return node.folders.flatMap((folder) => [folder.path, ...collectFolderPaths(folder)]);
}

function countFolders(node: TreeNode): number {
  return node.folders.reduce((total, folder) => total + 1 + countFolders(folder), 0);
}

function countFiles(node: TreeNode): number {
  return node.files.length + node.folders.reduce((total, folder) => total + countFiles(folder), 0);
}

function formatBytes(bytes: number) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function timeAgo(value: string) {
  const seconds = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

function formatSyncTime(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit"
  }).format(value);
}

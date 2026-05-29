import {
  GetObjectCommand,
  ListBucketsCommand,
  ListObjectsV2Command,
  S3Client
} from "@aws-sdk/client-s3";
import { demoBuckets, demoCsv, demoObjects } from "./demo";
import { CsvFilters, parseCsv } from "./csv";

export type BucketSummary = {
  name: string;
  region: string;
  objectCount: number;
  csvCount: number;
  totalSize: number;
  latestModified?: string;
};

export type ObjectSummary = {
  key: string;
  size: number;
  lastModified?: string;
  etag?: string;
  isCsv: boolean;
};

const region = process.env.AWS_REGION || "us-east-1";
const canonicalBucket = process.env.CANONICAL_S3_BUCKET?.trim();
const canonicalPrefix = process.env.CANONICAL_S3_PREFIX?.trim();

export function hasAwsCredentials() {
  return Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
}

function getClient() {
  return new S3Client({
    region,
    credentials: hasAwsCredentials()
      ? {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
          sessionToken: process.env.AWS_SESSION_TOKEN || undefined
        }
      : undefined
  });
}

function allowlist() {
  if (canonicalBucket) {
    return [canonicalBucket];
  }

  return (process.env.S3_BUCKET_ALLOWLIST || "")
    .split(",")
    .map((bucket) => bucket.trim())
    .filter(Boolean);
}

export async function listBucketSummaries(): Promise<{ mode: "live" | "demo"; buckets: BucketSummary[] }> {
  if (!hasAwsCredentials()) {
    return { mode: "demo", buckets: demoBuckets };
  }

  const client = getClient();
  const allowed = allowlist();
  const bucketNames = canonicalBucket
    ? [canonicalBucket]
    : (await client.send(new ListBucketsCommand({}))).Buckets?.map((bucket) => bucket.Name)
        .filter((name): name is string => Boolean(name))
        .filter((name) => allowed.length === 0 || allowed.includes(name)) || [];

  const buckets = await Promise.all(
    bucketNames.map(async (name) => {
      const objects = await listObjects(name, 1000);
      return {
        name,
        region,
        objectCount: objects.length,
        csvCount: objects.filter((object) => object.isCsv).length,
        totalSize: objects.reduce((sum, object) => sum + object.size, 0),
        latestModified: objects
          .map((object) => object.lastModified)
          .filter((date): date is string => Boolean(date))
          .sort()
          .at(-1)
      };
    })
  );

  return { mode: "live", buckets };
}

export async function listObjects(bucket: string, maxKeys = 250): Promise<ObjectSummary[]> {
  if (!hasAwsCredentials()) {
    return demoObjects;
  }

  const client = getClient();
  const response = await client.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: canonicalPrefix || undefined,
      MaxKeys: maxKeys
    })
  );

  return (response.Contents || []).map((object) => ({
    key: object.Key || "",
    size: object.Size || 0,
    lastModified: object.LastModified?.toISOString(),
    etag: object.ETag,
    isCsv: Boolean(object.Key?.toLowerCase().endsWith(".csv"))
  }));
}

export async function readCsv(bucket: string, key: string, page = 1, pageSize = 100, filters: CsvFilters = {}) {
  if (!hasAwsCredentials()) {
    return { ...demoCsv, page, pageSize };
  }

  const client = getClient();
  const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const content = await response.Body?.transformToString();
  return parseCsv(content || "", page, pageSize, filters);
}

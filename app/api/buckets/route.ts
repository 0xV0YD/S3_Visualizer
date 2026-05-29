import { NextResponse } from "next/server";
import { listBucketSummaries } from "@/lib/s3";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await listBucketSummaries());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load S3 buckets" },
      { status: 500 }
    );
  }
}

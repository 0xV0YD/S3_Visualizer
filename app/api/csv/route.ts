import { NextRequest, NextResponse } from "next/server";
import { readCsv } from "@/lib/s3";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const bucket = request.nextUrl.searchParams.get("bucket");
  const key = request.nextUrl.searchParams.get("key");
  const page = Number(request.nextUrl.searchParams.get("page") || 1);
  const pageSize = Number(request.nextUrl.searchParams.get("pageSize") || 100);
  const search = request.nextUrl.searchParams.get("search") || undefined;
  const eventTypes = (request.nextUrl.searchParams.get("eventTypes") || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const venue = request.nextUrl.searchParams.get("venue") || undefined;
  const domain = request.nextUrl.searchParams.get("domain") || undefined;

  if (!bucket || !key) {
    return NextResponse.json({ error: "Missing bucket or key parameter" }, { status: 400 });
  }

  try {
    return NextResponse.json({
      csv: await readCsv(bucket, key, page, pageSize, {
        search,
        eventTypes: eventTypes.length ? eventTypes : undefined,
        venue,
        domain
      })
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to read CSV object" },
      { status: 500 }
    );
  }
}

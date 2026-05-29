import { NextRequest, NextResponse } from "next/server";
import { listObjects } from "@/lib/s3";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const bucket = request.nextUrl.searchParams.get("bucket");

  if (!bucket) {
    return NextResponse.json({ error: "Missing bucket parameter" }, { status: 400 });
  }

  try {
    return NextResponse.json({ objects: await listObjects(bucket) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load S3 objects" },
      { status: 500 }
    );
  }
}

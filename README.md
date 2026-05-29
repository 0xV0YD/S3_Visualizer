# S3 CSV Visualizer

A polished Next.js dashboard for browsing S3 buckets, watching CSV files update, and previewing live CSV data with summary metrics.

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Add AWS credentials to `.env.local`:

```bash
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key
AWS_SESSION_TOKEN=
S3_BUCKET_ALLOWLIST=
CANONICAL_S3_BUCKET=
CANONICAL_S3_PREFIX=
NEXT_PUBLIC_REFRESH_INTERVAL_MS=5000
```

If credentials are missing, the app automatically starts in demo mode so the UI can be reviewed immediately.
If `CANONICAL_S3_BUCKET` is set, the app uses that bucket directly instead of calling `ListBuckets`. If `CANONICAL_S3_PREFIX` is set, only objects under that prefix are shown.

## Docker

The app can be built and run with Docker Compose:

```bash
make run
```

This builds the production image, starts the container, and opens `http://localhost:3001`.

Useful commands:

```bash
make up
make logs
make down
make restart
```

To use a different host port:

```bash
APP_PORT=3010 APP_URL=http://localhost:3010 make run
```

## Features

- Server-side AWS S3 access through Next.js API routes
- Bucket summaries with object counts, CSV counts, data footprint, and latest modification time
- CSV object picker and parsed table preview
- Numeric CSV column summaries
- Automatic polling for newly written S3 data
- Dark and light mode
- Responsive professional dashboard UI

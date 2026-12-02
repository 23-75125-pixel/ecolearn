import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Lightweight liveness/readiness endpoint for Docker and Kubernetes probes. */
export function GET() {
  return NextResponse.json(
    { status: "ok", service: "ecolearn-web" },
    { headers: { "Cache-Control": "no-store" } },
  );
}

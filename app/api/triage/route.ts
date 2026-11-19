import { NextResponse } from "next/server";
import { triage } from "../../../lib/llm-triage";
import { getSampleTickets } from "../../../lib/triage";

// The sample queue is fixed, so triage it at most once a day instead of on
// every request.
export const revalidate = 86400;

export async function GET() {
  const tickets = await Promise.all(
    getSampleTickets().map(async (ticket) => ({ ...ticket, triage: await triage(ticket) }))
  );

  return NextResponse.json({ tickets });
}

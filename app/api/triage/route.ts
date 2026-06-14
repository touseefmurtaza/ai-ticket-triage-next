import { NextResponse } from "next/server";
import { getSampleTickets, triageTicket } from "../../../lib/triage";

export async function GET() {
  const tickets = getSampleTickets().map((ticket) => ({
    ...ticket,
    triage: triageTicket(ticket)
  }));

  return NextResponse.json({ tickets });
}

import { Activity, Bot, Clock, ShieldCheck, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { hasApiKey, triage } from "../lib/llm-triage";
import { getSampleTickets } from "../lib/triage";

// Re-triage the sample queue at most once a day.
export const revalidate = 86400;

const priorityClass = {
  Low: "low",
  Normal: "normal",
  High: "high",
  Urgent: "urgent"
};

export default async function Page() {
  const tickets = await Promise.all(
    getSampleTickets().map(async (ticket) => ({ ...ticket, triage: await triage(ticket) }))
  );

  const urgentCount = tickets.filter((ticket) => ticket.triage.priority === "Urgent").length;
  const engineeringCount = tickets.filter((ticket) => ticket.triage.owner === "Engineering").length;
  const avgConfidence = Math.round(
    tickets.reduce((sum, ticket) => sum + ticket.triage.confidence, 0) / tickets.length
  );
  const waitingLong = tickets.filter((ticket) => ticket.ageMinutes > 120).length;
  const claudeCount = tickets.filter((ticket) => ticket.triage.source === "claude").length;
  const queueNote =
    claudeCount === tickets.length
      ? "tickets triaged by Claude."
      : claudeCount === 0
        ? hasApiKey()
          ? "tickets triaged by keyword rules because the Claude call failed. Check the server logs."
          : "tickets triaged by keyword rules. Set ANTHROPIC_API_KEY to use Claude."
        : `tickets: ${claudeCount} triaged by Claude, the rest by keyword rules after a failed call.`;

  return (
    <main>
      <section className="hero">
        <div>
          <p className="eyebrow">AI support operations prototype</p>
          <h1>Ticket triage that turns noisy queues into action.</h1>
          <p className="lede">
            A Next.js dashboard for classifying customer tickets, routing ownership, estimating confidence, and
            drafting concise first responses.
          </p>
        </div>
        <div className="heroPanel" aria-label="Queue summary">
          <div className="panelTop">
            <Bot size={22} />
            <span>Live Queue</span>
          </div>
          <strong>{tickets.length}</strong>
          <p>{queueNote}</p>
        </div>
      </section>

      <section className="metrics" aria-label="Triage metrics">
        <Metric icon={<Sparkles />} label="Urgent" value={urgentCount.toString()} />
        <Metric icon={<Activity />} label="Engineering" value={engineeringCount.toString()} />
        <Metric icon={<ShieldCheck />} label="Avg confidence" value={`${avgConfidence}%`} />
        <Metric icon={<Clock />} label="Waiting 2h+" value={waitingLong.toString()} />
      </section>

      <section className="queue">
        {tickets.map((ticket) => (
          <article className="ticket" key={ticket.id}>
            <div className="ticketHeader">
              <div>
                <span>{ticket.id}</span>
                <h2>{ticket.subject}</h2>
                <p>{ticket.company} / {ticket.plan} / {ticket.ageMinutes}m old</p>
              </div>
              <strong className={priorityClass[ticket.triage.priority]}>{ticket.triage.priority}</strong>
            </div>
            <p className="body">{ticket.body}</p>
            <div className="analysis">
              <span>{ticket.triage.category}</span>
              <span>{ticket.triage.sentiment}</span>
              <span>{ticket.triage.owner}</span>
              <span>{ticket.triage.confidence}% confidence</span>
              <span className="source">{ticket.triage.source === "claude" ? "Claude" : "Rules"}</span>
            </div>
            {ticket.triage.reasoning && <p className="reasoning">{ticket.triage.reasoning}</p>}
            <div className="draft">
              <strong>Suggested reply</strong>
              <p>{ticket.triage.draft}</p>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="metric">
      <span>{icon}</span>
      <p>{label}</p>
      <strong>{value}</strong>
    </div>
  );
}

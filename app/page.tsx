import { Activity, Bot, Clock, ShieldCheck, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { getSampleTickets, triageTicket } from "../lib/triage";

const priorityClass = {
  Low: "low",
  Normal: "normal",
  High: "high",
  Urgent: "urgent"
};

export default function Page() {
  const tickets = getSampleTickets().map((ticket) => ({
    ...ticket,
    triage: triageTicket(ticket)
  }));

  const urgentCount = tickets.filter((ticket) => ticket.triage.priority === "Urgent").length;
  const engineeringCount = tickets.filter((ticket) => ticket.triage.owner === "Engineering").length;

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
          <p>tickets analyzed with deterministic triage logic.</p>
        </div>
      </section>

      <section className="metrics" aria-label="Triage metrics">
        <Metric icon={<Sparkles />} label="Urgent" value={urgentCount.toString()} />
        <Metric icon={<Activity />} label="Engineering" value={engineeringCount.toString()} />
        <Metric icon={<ShieldCheck />} label="Avg confidence" value="82%" />
        <Metric icon={<Clock />} label="SLA risk" value="2" />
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
            </div>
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

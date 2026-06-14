export type Ticket = {
  id: string;
  company: string;
  subject: string;
  body: string;
  plan: "Starter" | "Growth" | "Enterprise";
  ageMinutes: number;
};

export type TriageResult = {
  priority: "Low" | "Normal" | "High" | "Urgent";
  sentiment: "Positive" | "Neutral" | "Frustrated" | "Critical";
  category: "Billing" | "Reliability" | "Access" | "Product" | "Security";
  owner: "Support" | "Engineering" | "Success" | "Security";
  confidence: number;
  nextAction: string;
  draft: string;
};

const categoryKeywords: Record<TriageResult["category"], string[]> = {
  Billing: ["invoice", "billing", "charge", "refund", "payment", "subscription"],
  Reliability: ["down", "timeout", "latency", "slow", "crash", "error", "incident"],
  Access: ["login", "password", "sso", "permission", "invite", "access"],
  Product: ["feature", "workflow", "export", "dashboard", "integration", "report"],
  Security: ["breach", "token", "audit", "vulnerability", "phishing", "compliance"]
};

const sampleTickets: Ticket[] = [
  {
    id: "TKT-1048",
    company: "Northstar Legal",
    subject: "SSO login failures for our operations team",
    body: "Our staff cannot sign in through SSO this morning. We have a client review in two hours and need access restored quickly.",
    plan: "Enterprise",
    ageMinutes: 28
  },
  {
    id: "TKT-1049",
    company: "BrightCart",
    subject: "Unexpected invoice increase",
    body: "The invoice is much higher than expected after adding three temporary users. Can someone explain the charge?",
    plan: "Growth",
    ageMinutes: 186
  },
  {
    id: "TKT-1050",
    company: "Fleetline AI",
    subject: "Webhook latency is causing delayed dispatches",
    body: "Webhook responses are taking 20-40 seconds. This is affecting dispatch automation and we need engineering eyes on it.",
    plan: "Enterprise",
    ageMinutes: 51
  },
  {
    id: "TKT-1051",
    company: "MuseLab",
    subject: "Can we export annotated reports?",
    body: "We love the dashboard. Is there a way to export reports with internal annotations and comments for clients?",
    plan: "Starter",
    ageMinutes: 412
  }
];

export function getSampleTickets() {
  return sampleTickets;
}

export function triageTicket(ticket: Ticket): TriageResult {
  const text = `${ticket.subject} ${ticket.body}`.toLowerCase();
  const category = pickCategory(text);
  const sentiment = detectSentiment(text);
  const priority = scorePriority(ticket, sentiment, category);
  const owner = pickOwner(category, priority);
  const confidence = confidenceScore(text, category, sentiment);
  const nextAction = buildNextAction(category, owner, priority);

  return {
    priority,
    sentiment,
    category,
    owner,
    confidence,
    nextAction,
    draft: buildDraft(ticket, category, nextAction)
  };
}

function pickCategory(text: string): TriageResult["category"] {
  let best: TriageResult["category"] = "Product";
  let bestScore = 0;

  for (const [category, keywords] of Object.entries(categoryKeywords) as Array<
    [TriageResult["category"], string[]]
  >) {
    const score = keywords.filter((keyword) => text.includes(keyword)).length;
    if (score > bestScore) {
      best = category;
      bestScore = score;
    }
  }

  return best;
}

function detectSentiment(text: string): TriageResult["sentiment"] {
  if (/(breach|down|cannot|blocked|urgent|critical|outage|security)/.test(text)) return "Critical";
  if (/(frustrated|angry|higher than expected|delayed|slow|failed|failure)/.test(text)) return "Frustrated";
  if (/(love|great|thanks|happy)/.test(text)) return "Positive";
  return "Neutral";
}

function scorePriority(ticket: Ticket, sentiment: TriageResult["sentiment"], category: TriageResult["category"]) {
  let score = ticket.plan === "Enterprise" ? 3 : ticket.plan === "Growth" ? 2 : 1;
  if (sentiment === "Critical") score += 3;
  if (sentiment === "Frustrated") score += 2;
  if (category === "Security" || category === "Reliability") score += 2;
  if (ticket.ageMinutes > 120) score += 1;

  if (score >= 7) return "Urgent";
  if (score >= 5) return "High";
  if (score >= 3) return "Normal";
  return "Low";
}

function pickOwner(category: TriageResult["category"], priority: TriageResult["priority"]): TriageResult["owner"] {
  if (category === "Security") return "Security";
  if (category === "Reliability" || priority === "Urgent") return "Engineering";
  if (category === "Billing") return "Success";
  return "Support";
}

function confidenceScore(text: string, category: TriageResult["category"], sentiment: TriageResult["sentiment"]) {
  const keywordHits = categoryKeywords[category].filter((keyword) => text.includes(keyword)).length;
  const base = 62 + keywordHits * 9 + (sentiment === "Neutral" ? 0 : 8);
  return Math.min(base, 96);
}

function buildNextAction(
  category: TriageResult["category"],
  owner: TriageResult["owner"],
  priority: TriageResult["priority"]
) {
  if (priority === "Urgent") return `Page ${owner} and send a status update within 15 minutes.`;
  if (category === "Billing") return "Validate account changes, explain charges, and offer a billing review call.";
  if (category === "Product") return "Share current workflow options and log the feature signal for product review.";
  return `Assign to ${owner} with customer impact, timeline, and reproduction details.`;
}

function buildDraft(ticket: Ticket, category: TriageResult["category"], nextAction: string) {
  return `Hi ${ticket.company} team, thanks for the clear context. I have categorized this as ${category.toLowerCase()} and started the next step: ${nextAction} I will keep this thread updated as soon as there is progress.`;
}

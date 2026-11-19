import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { triageTicket, type Ticket, type TriageResult } from "./triage";

const MODEL = "claude-opus-5-5";

// The schema the model must answer in. The API enforces it, and parse()
// validates it again on our side before anything reaches the UI.
const TriageSchema = z.object({
  category: z.enum(["Billing", "Reliability", "Access", "Product", "Security"]),
  sentiment: z.enum(["Positive", "Neutral", "Frustrated", "Critical"]),
  priority: z.enum(["Low", "Normal", "High", "Urgent"]),
  owner: z.enum(["Support", "Engineering", "Success", "Security"]),
  confidence: z.number().int().min(0).max(100),
  reasoning: z.string(),
  nextAction: z.string(),
  draft: z.string()
});

const SYSTEM_PROMPT = `You triage incoming support tickets for a B2B SaaS company.

For each ticket, decide:
- category: what the problem is actually about, not just which keywords appear.
- sentiment: how the customer feels. "Critical" means they are blocked or describing an outage or security issue.
- priority: weigh business impact. Enterprise customers who are blocked, outages, and anything security-related go to the top. Tickets that have waited over two hours deserve a bump. Feature questions are rarely above Normal.
- owner: Security handles anything that could be a security issue, Engineering handles outages and bugs, Success handles billing and account questions, Support handles everything else.
- confidence: 0-100, how sure you are of the category and owner. Use lower numbers when the ticket is vague or could fit two categories.
- reasoning: one or two sentences a support lead could skim to see why you routed it this way.
- nextAction: the concrete next step for the owner, in one sentence.
- draft: a short first reply to the customer (3-5 sentences). Acknowledge the specific problem, say what happens next, and don't promise timelines or fixes the team hasn't committed to. Plain text, no sign-off placeholder.`;

export type TriageSource = "claude" | "rules";

export type TriageOutcome = TriageResult & {
  source: TriageSource;
  reasoning?: string;
};

let client: Anthropic | null = null;

function getClient() {
  client ??= new Anthropic();
  return client;
}

export function hasApiKey() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export async function triageWithClaude(ticket: Ticket): Promise<TriageOutcome> {
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 4096,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    // Classification is a light task, so low effort keeps it fast and cheap.
    output_config: { effort: "low", format: zodOutputFormat(TriageSchema) },
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          `Ticket ${ticket.id} from ${ticket.company} (${ticket.plan} plan), waiting ${ticket.ageMinutes} minutes.`,
          `Subject: ${ticket.subject}`,
          "",
          ticket.body
        ].join("\n")
      }
    ]
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error(`Claude returned no triage for ${ticket.id} (stop_reason: ${response.stop_reason})`);
  }

  return { ...response.parsed_output, source: "claude" };
}

// Uses Claude when an API key is configured. Falls back to the keyword rules
// when there's no key or the call fails, so the dashboard always renders and
// says which one produced each result.
export async function triage(ticket: Ticket): Promise<TriageOutcome> {
  if (hasApiKey()) {
    try {
      return await triageWithClaude(ticket);
    } catch (error) {
      console.error(`[triage] Claude call failed for ${ticket.id}, using rules instead:`, error);
    }
  }
  return { ...triageTicket(ticket), source: "rules" };
}

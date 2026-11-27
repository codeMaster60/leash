// Leash MCP server (Streamable HTTP, stateless, JSON responses).
// This is the plug between the customer's own Claude and Leash.
// Leash itself contains no AI: Claude plans, Leash applies fixed rules.

import { createRequest, getPolicy, getRequest, listRequests, STATUS_LABEL, type SpendRequest } from "@/lib/store";
import { inr, policySummary } from "@/lib/policy";

export const dynamic = "force-dynamic";

const SUPPORTED = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const INSTRUCTIONS =
  "Leash is the company's spend-policy system. Before planning any work trip, purchase, software subscription or expense, " +
  "call get_spend_policy and plan within the limits. Then call submit_spend_request for every planned spend, even if it is " +
  "within policy, so it is recorded. Leash checks each item with fixed rules and either auto-approves it or routes it to the manager. " +
  "If an item must be over policy, explain why in the justification. If the user shares a screenshot, quote or receipt, read the " +
  "vendor, city, dates, nights and amount from it. Amounts are in INR.";

const TOOLS = [
  {
    name: "get_spend_policy",
    title: "Get spend policy",
    description:
      "Get the company's current spend policy from Leash (limits per category, metro-city hotel caps, cabin class, auto-approve limit). " +
      "Call this BEFORE planning any work trip, purchase or expense so the plan stays within policy.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true },
  },
  {
    name: "submit_spend_request",
    title: "Submit spend request",
    description:
      "Submit a planned spend (work trip, purchase, software, expense) to Leash. Leash checks every item against company policy " +
      "with fixed rules: if everything is within policy and the total is under the auto-approve limit it is auto-approved, otherwise " +
      "it goes to the manager, who can edit amounts and approve or reject in the Leash app. Submit EVERY planned spend, even when it is " +
      "within policy. Returns the request ID, status and a link.",
    inputSchema: {
      type: "object",
      properties: {
        employee_name: { type: "string", description: "Name of the employee who will spend, e.g. 'Sai (Product)'. Ask the user if unknown." },
        title: { type: "string", description: "Short title, e.g. 'Mumbai client visit'." },
        purpose: { type: "string", description: "Business purpose in one or two sentences." },
        justification: {
          type: "string",
          description: "Why any over-policy item is needed. Leave empty if everything is within policy.",
        },
        items: {
          type: "array",
          minItems: 1,
          description: "Every cost in the plan, one entry per cost.",
          items: {
            type: "object",
            properties: {
              category: {
                type: "string",
                enum: ["flight", "hotel", "meals", "local_transport", "software", "other"],
              },
              description: { type: "string", description: "What it is, e.g. 'Hyderabad → Mumbai return, economy'." },
              vendor: { type: "string", description: "Airline, hotel, tool or shop name, if known." },
              city: { type: "string", description: "City, for hotels (metro cities have a higher cap)." },
              amount: { type: "number", description: "Total amount for this item in INR (not per night)." },
              units: {
                type: "integer",
                description: "Nights for hotels, days for meals/transport, seats for software, tickets for flights. Default 1.",
              },
              travel_class: { type: "string", description: "For flights: economy, premium economy, business." },
              date: { type: "string", description: "Date or date range, e.g. '2 Dec–3 Dec'." },
            },
            required: ["category", "description", "amount"],
          },
        },
      },
      required: ["title", "items"],
    },
  },
  {
    name: "check_request_status",
    title: "Check request status",
    description:
      "Check whether a Leash spend request has been approved, the approved amount per item, and any manager note. " +
      "Use this when the user asks if their request is approved, and spend only up to the approved amounts.",
    inputSchema: {
      type: "object",
      properties: { request_id: { type: "string", description: "Request ID like LSH-1004." } },
      required: ["request_id"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_my_requests",
    title: "List spend requests",
    description: "List recent Leash spend requests, optionally for one employee, with their status.",
    inputSchema: {
      type: "object",
      properties: { employee_name: { type: "string", description: "Filter by employee name (optional)." } },
    },
    annotations: { readOnlyHint: true },
  },
];

function describe(r: SpendRequest, base: string) {
  const lines = [
    `${r.ref}: ${r.title} (${r.employee})`,
    `Status: ${STATUS_LABEL[r.status]}`,
    `Requested: ${inr(r.total_requested)}` + (r.total_approved != null ? ` | Approved: ${inr(r.total_approved)}` : ""),
    "Items:",
    ...r.items.map((it) => {
      let s = `- ${it.description}: ${inr(it.amount)}` + (it.units > 1 ? ` (${inr(it.per_unit)} ${it.unit})` : "");
      s += it.within_policy ? " [within policy]" : ` [OVER POLICY: ${it.violation}]`;
      if (it.approved_amount != null && r.status !== "auto_approved") s += ` → approved ${inr(it.approved_amount)}`;
      return s;
    }),
  ];
  if (r.status === "pending" && r.reasons.length) lines.push(`Why it needs approval: ${r.reasons.join("; ")}`);
  if (r.manager_note) lines.push(`Manager note: ${r.manager_note}`);
  lines.push(`Link: ${base}/requests/${r.id}`);
  return lines.join("\n");
}

async function callTool(name: string, args: Record<string, unknown>, base: string): Promise<string> {
  switch (name) {
    case "get_spend_policy": {
      const p = await getPolicy();
      return policySummary(p);
    }
    case "submit_spend_request": {
      const r = await createRequest({
        employee_name: args.employee_name as string | undefined,
        title: args.title as string,
        purpose: args.purpose as string | undefined,
        justification: args.justification as string | undefined,
        items: (typeof args.items === "string" ? JSON.parse(args.items) : args.items) as never,
      });
      const next =
        r.status === "pending"
          ? "Next: the manager reviews it in Leash. Tell the user it is waiting for approval and share the link. They can ask you to check the status later."
          : "Next: it is auto-approved. The user can go ahead and book within these amounts.";
      return `Request created in Leash.\n${describe(r, base)}\n\n${next}`;
    }
    case "check_request_status": {
      const r = await getRequest(String(args.request_id ?? ""));
      if (!r) throw new Error(`No request found with ID ${args.request_id}.`);
      return describe(r, base);
    }
    case "list_my_requests": {
      const list = await listRequests((args.employee_name as string) || undefined);
      if (!list.length) return "No requests found.";
      return list
        .slice(0, 20)
        .map((r) => `${r.ref} | ${r.title} | ${r.employee} | ${STATUS_LABEL[r.status]} | ${inr(r.total_requested)}`)
        .join("\n");
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

type RpcMsg = { jsonrpc: "2.0"; id?: string | number | null; method?: string; params?: Record<string, unknown> };

async function handle(msg: RpcMsg, base: string) {
  const id = msg.id;
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id, result });
  const err = (code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return err(-32600, "Invalid request");
  const isNotification = id === undefined || id === null;

  switch (msg.method) {
    case "initialize": {
      const asked = String(msg.params?.protocolVersion ?? "");
      return ok({
        protocolVersion: SUPPORTED.includes(asked) ? asked : SUPPORTED[1],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "leash", title: "Leash", version: "0.1.0" },
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const name = String(msg.params?.name ?? "");
      const args = (msg.params?.arguments ?? {}) as Record<string, unknown>;
      try {
        const text = await callTool(name, args, base);
        return ok({ content: [{ type: "text", text }] });
      } catch (e) {
        return ok({ content: [{ type: "text", text: `Error: ${(e as Error).message}` }], isError: true });
      }
    }
    case "resources/list":
      return ok({ resources: [] });
    case "prompts/list":
      return ok({ prompts: [] });
    default:
      if (isNotification) return null;
      return err(-32601, `Method not found: ${msg.method}`);
  }
}

function baseUrl(req: Request) {
  const h = req.headers;
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  const base = baseUrl(req);
  const batch = Array.isArray(body);
  const msgs = (batch ? body : [body]) as RpcMsg[];
  const out = [];
  for (const m of msgs) {
    const isNotification = m && (m.id === undefined || m.id === null) && typeof m.method === "string";
    const res = await handle(m, base);
    if (!isNotification && res) out.push(res);
  }
  if (out.length === 0) return new Response(null, { status: 202 });
  return Response.json(batch ? out : out[0]);
}

export async function GET() {
  return new Response("Leash MCP endpoint. Connect it to Claude as a custom connector.", {
    status: 405,
    headers: { Allow: "POST" },
  });
}

export async function DELETE() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}

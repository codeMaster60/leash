import { q, ready } from "./db";
import { checkItems, DEFAULT_POLICY, inr, type CheckedItem, type ItemInput, type Policy } from "./policy";

export type Activity = { at: string; actor: string; text: string };

export type SpendRequest = {
  id: number;
  ref: string;
  employee: string;
  title: string;
  purpose: string | null;
  justification: string | null;
  items: CheckedItem[];
  status: "auto_approved" | "pending" | "approved" | "rejected";
  total_requested: number;
  total_approved: number | null;
  reasons: string[];
  manager_note: string | null;
  decided_by: string | null;
  activity: Activity[];
  created_at: string;
  decided_at: string | null;
};

export const STATUS_LABEL: Record<SpendRequest["status"], string> = {
  auto_approved: "Auto-approved",
  pending: "Needs approval",
  approved: "Approved",
  rejected: "Rejected",
};

export const refOf = (id: number) => `LSH-${1000 + id}`;

export function parseRef(ref: string | number): number | null {
  const s = String(ref).trim().toUpperCase().replace(/^LSH-?/, "");
  const n = Number(s);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n >= 1000 ? n - 1000 : n;
}

function toJson(v: unknown) {
  return typeof v === "string" ? JSON.parse(v) : v;
}

function rowToRequest(r: Record<string, unknown>): SpendRequest {
  const id = Number(r.id);
  return {
    id,
    ref: refOf(id),
    employee: String(r.employee),
    title: String(r.title),
    purpose: (r.purpose as string) ?? null,
    justification: (r.justification as string) ?? null,
    items: toJson(r.items) as CheckedItem[],
    status: r.status as SpendRequest["status"],
    total_requested: Number(r.total_requested),
    total_approved: r.total_approved == null ? null : Number(r.total_approved),
    reasons: toJson(r.reasons) as string[],
    manager_note: (r.manager_note as string) ?? null,
    decided_by: (r.decided_by as string) ?? null,
    activity: toJson(r.activity) as Activity[],
    created_at: new Date(r.created_at as string).toISOString(),
    decided_at: r.decided_at ? new Date(r.decided_at as string).toISOString() : null,
  };
}

async function init() {
  await q(`CREATE TABLE IF NOT EXISTS leash_settings (key text PRIMARY KEY, value jsonb NOT NULL)`);
  await q(`CREATE TABLE IF NOT EXISTS leash_requests (
    id serial PRIMARY KEY,
    employee text NOT NULL,
    title text NOT NULL,
    purpose text,
    justification text,
    items jsonb NOT NULL,
    status text NOT NULL,
    total_requested double precision NOT NULL,
    total_approved double precision,
    reasons jsonb NOT NULL DEFAULT '[]',
    manager_note text,
    decided_by text,
    activity jsonb NOT NULL DEFAULT '[]',
    created_at timestamptz NOT NULL DEFAULT now(),
    decided_at timestamptz
  )`);
  const inserted = await q(
    `INSERT INTO leash_settings (key, value) VALUES ('policy', $1::jsonb) ON CONFLICT (key) DO NOTHING RETURNING key`,
    [JSON.stringify(DEFAULT_POLICY)],
  );
  if (inserted.length > 0) await seed();
}

export const ensure = () => ready(init);

export async function getPolicy(): Promise<Policy> {
  await ensure();
  const rows = await q<{ value: unknown }>(`SELECT value FROM leash_settings WHERE key = 'policy'`);
  return (rows[0] ? toJson(rows[0].value) : DEFAULT_POLICY) as Policy;
}

export async function savePolicy(p: Policy) {
  await ensure();
  await q(
    `INSERT INTO leash_settings (key, value) VALUES ('policy', $1::jsonb)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [JSON.stringify(p)],
  );
}

export type NewRequest = {
  employee_name?: string;
  title: string;
  purpose?: string;
  justification?: string;
  items: ItemInput[];
  via?: string;
};

export async function createRequest(input: NewRequest, skipEnsure = false): Promise<SpendRequest> {
  if (!skipEnsure) await ensure();
  const policy = await getPolicyRaw();
  if (!input.title || !String(input.title).trim()) throw new Error("A request needs a title.");
  const check = checkItems(policy, input.items);
  const employee = (input.employee_name || "Demo Employee").toString().slice(0, 80);
  const now = new Date().toISOString();
  const via = input.via ?? "Claude";
  const status = check.needsApproval ? "pending" : "auto_approved";
  const items = check.items.map((it) => ({ ...it, approved_amount: status === "auto_approved" ? it.amount : null }));
  const activity: Activity[] = [
    { at: now, actor: via, text: `Submitted on behalf of ${employee}: ${items.length} item(s), ${inr(check.total)}` },
    check.needsApproval
      ? { at: now, actor: "Leash", text: `Policy check: needs manager approval (${check.reasons.length} reason${check.reasons.length > 1 ? "s" : ""})` }
      : { at: now, actor: "Leash", text: "Policy check: every item within policy, auto-approved" },
  ];
  const rows = await q(
    `INSERT INTO leash_requests (employee, title, purpose, justification, items, status, total_requested, total_approved, reasons, activity)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9::jsonb, $10::jsonb) RETURNING *`,
    [
      employee,
      String(input.title).slice(0, 160),
      input.purpose ? String(input.purpose).slice(0, 1000) : null,
      input.justification ? String(input.justification).slice(0, 2000) : null,
      JSON.stringify(items),
      status,
      check.total,
      status === "auto_approved" ? check.total : null,
      JSON.stringify(check.reasons),
      JSON.stringify(activity),
    ],
  );
  return rowToRequest(rows[0]);
}

async function getPolicyRaw(): Promise<Policy> {
  const rows = await q<{ value: unknown }>(`SELECT value FROM leash_settings WHERE key = 'policy'`);
  return (rows[0] ? toJson(rows[0].value) : DEFAULT_POLICY) as Policy;
}

export async function getRequest(ref: string | number): Promise<SpendRequest | null> {
  await ensure();
  const id = parseRef(ref);
  if (!id) return null;
  const rows = await q(`SELECT * FROM leash_requests WHERE id = $1`, [id]);
  return rows[0] ? rowToRequest(rows[0]) : null;
}

export async function listRequests(employee?: string): Promise<SpendRequest[]> {
  await ensure();
  const rows = employee
    ? await q(`SELECT * FROM leash_requests WHERE lower(employee) = lower($1) ORDER BY id DESC LIMIT 50`, [employee])
    : await q(`SELECT * FROM leash_requests ORDER BY id DESC LIMIT 100`);
  return rows.map(rowToRequest);
}

export async function decide(
  ref: string | number,
  d: { decision: "approve" | "reject" | "reopen"; approved?: (number | null)[]; note?: string; by?: string },
): Promise<SpendRequest> {
  const req = await getRequest(ref);
  if (!req) throw new Error("Request not found.");
  const by = (d.by || "Manager").slice(0, 80);
  const now = new Date().toISOString();
  const note = d.note?.trim() ? d.note.trim().slice(0, 1000) : null;
  let items = req.items;
  let status: SpendRequest["status"];
  let totalApproved: number | null;
  let text: string;

  if (d.decision === "reopen") {
    status = "pending";
    items = items.map((it) => ({ ...it, approved_amount: null }));
    totalApproved = null;
    text = "Reopened for review";
  } else if (d.decision === "reject") {
    status = "rejected";
    items = items.map((it) => ({ ...it, approved_amount: 0 }));
    totalApproved = 0;
    text = "Rejected";
  } else {
    status = "approved";
    const changes: string[] = [];
    items = items.map((it, i) => {
      const raw = d.approved?.[i];
      // A manager can lower an amount, never raise it above what was asked.
      const val = raw == null || !Number.isFinite(raw) ? it.amount : Math.min(it.amount, Math.max(0, Math.round(raw)));
      if (val !== it.amount) changes.push(`${it.description}: ${inr(it.amount)} → ${inr(val)}`);
      return { ...it, approved_amount: val };
    });
    totalApproved = items.reduce((s, it) => s + (it.approved_amount ?? 0), 0);
    text = changes.length
      ? `Approved ${inr(totalApproved)} with edits (${changes.join("; ")})`
      : `Approved ${inr(totalApproved)} as requested`;
  }
  if (note) text += `. Note: "${note}"`;

  const activity = [...req.activity, { at: now, actor: by, text }];
  const rows = await q(
    `UPDATE leash_requests SET status = $2, items = $3::jsonb, total_approved = $4, manager_note = $5,
       decided_by = $6, decided_at = $7, activity = $8::jsonb WHERE id = $1 RETURNING *`,
    [
      req.id,
      status,
      JSON.stringify(items),
      totalApproved,
      d.decision === "reopen" ? null : note,
      d.decision === "reopen" ? null : by,
      d.decision === "reopen" ? null : now,
      JSON.stringify(activity),
    ],
  );
  return rowToRequest(rows[0]);
}

// Example data so the dashboard isn't empty the first time it opens.
async function seed() {
  await createRequest(
    {
      employee_name: "Priya (Operations)",
      title: "Pune vendor visit",
      purpose: "Quarterly review with our packaging vendor in Pune",
      items: [
        { category: "flight", description: "Hyderabad → Pune return, economy", vendor: "IndiGo", amount: 7400, travel_class: "economy" },
        { category: "hotel", description: "1 night near Hinjewadi", vendor: "Lemon Tree", city: "Pune", amount: 5200, units: 1 },
        { category: "meals", description: "Meals, 1 day", amount: 900, units: 1 },
      ],
    },
    true,
  );
  const r = await createRequest(
    {
      employee_name: "Rahul (Design)",
      title: "Figma seats for design team",
      purpose: "3 new designers joining in December",
      justification: "Needed for the new onboarding redesign",
      items: [{ category: "software", description: "Figma Professional, 3 seats, monthly", vendor: "Figma", amount: 6900, units: 3 }],
    },
    true,
  );
  void r;
  await createRequest(
    {
      employee_name: "Ananya (Sales)",
      title: "Bengaluru client workshop",
      purpose: "On-site workshop with a prospective enterprise client",
      justification:
        "The client's office is in Whitefield. Hotels within policy are 20+ km away, which would mean 2+ hours of traffic each day.",
      items: [
        { category: "flight", description: "Hyderabad → Bengaluru return, economy", vendor: "Air India", amount: 9800, travel_class: "economy" },
        { category: "hotel", description: "2 nights in Whitefield", vendor: "Marriott Whitefield", city: "Bengaluru", amount: 17000, units: 2 },
        { category: "local_transport", description: "Cabs, 2 days", amount: 1800, units: 2 },
      ],
    },
    true,
  );
}

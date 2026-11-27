// Leash's policy engine. Fixed, deterministic rules: no AI.
// Claude plans the spend; this code decides whether it is within policy.

export type Category = "flight" | "hotel" | "meals" | "local_transport" | "software" | "other";

export type Rule = {
  category: Category;
  label: string;
  unit: string; // what one "unit" of this item is
  limit: number; // max amount per unit
  metroLimit?: number; // hotels: higher cap in metro cities
  allowedClass?: string; // flights: allowed cabin class
};

export type Policy = {
  company: string;
  autoApproveLimit: number; // requests above this total always need a manager
  rules: Rule[];
  metroCities: string[];
};

export const DEFAULT_POLICY: Policy = {
  company: "Acme Technologies",
  autoApproveLimit: 15000,
  rules: [
    { category: "flight", label: "Flights", unit: "per ticket", limit: 12000, allowedClass: "economy" },
    { category: "hotel", label: "Hotels", unit: "per night", limit: 4000, metroLimit: 6000 },
    { category: "meals", label: "Meals", unit: "per day", limit: 1500 },
    { category: "local_transport", label: "Local transport", unit: "per day", limit: 1200 },
    { category: "software", label: "Software", unit: "per seat per month", limit: 2500 },
    { category: "other", label: "Other", unit: "per item", limit: 5000 },
  ],
  metroCities: [
    "mumbai", "delhi", "new delhi", "bengaluru", "bangalore", "chennai",
    "hyderabad", "kolkata", "pune", "gurugram", "gurgaon", "noida",
  ],
};

export type ItemInput = {
  category: string;
  description: string;
  vendor?: string;
  city?: string;
  amount: number;
  units?: number;
  travel_class?: string;
  date?: string;
};

export type CheckedItem = {
  category: Category;
  description: string;
  vendor: string | null;
  city: string | null;
  amount: number;
  units: number;
  unit: string;
  travel_class: string | null;
  date: string | null;
  per_unit: number;
  limit: number;
  within_policy: boolean;
  violation: string | null;
  approved_amount: number | null;
};

const SYNONYMS: Record<string, Category> = {
  flight: "flight", flights: "flight", airfare: "flight", air: "flight", plane: "flight",
  hotel: "hotel", hotels: "hotel", stay: "hotel", accommodation: "hotel", lodging: "hotel",
  meal: "meals", meals: "meals", food: "meals", dining: "meals", per_diem: "meals",
  local_transport: "local_transport", cab: "local_transport", cabs: "local_transport", taxi: "local_transport",
  uber: "local_transport", ola: "local_transport", transport: "local_transport", commute: "local_transport",
  software: "software", saas: "software", subscription: "software", tool: "software", license: "software",
  other: "other",
};

export function normalizeCategory(raw: string): Category {
  const key = (raw || "").toLowerCase().trim().replace(/[\s-]+/g, "_");
  return SYNONYMS[key] ?? "other";
}

export function ruleFor(policy: Policy, c: Category): Rule {
  return policy.rules.find((r) => r.category === c) ?? policy.rules.find((r) => r.category === "other")!;
}

export function isMetro(policy: Policy, city?: string | null) {
  if (!city) return false;
  const c = city.toLowerCase().trim();
  return policy.metroCities.some((m) => c.includes(m));
}

export function inr(n: number | null | undefined) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
    Number(n ?? 0),
  );
}

export function checkItems(policy: Policy, items: ItemInput[]) {
  if (!Array.isArray(items) || items.length === 0) throw new Error("A request needs at least one item.");

  const checked: CheckedItem[] = items.map((raw, i) => {
    const amount = typeof raw.amount === "string" ? Number(String(raw.amount).replace(/[^0-9.]/g, "")) : Number(raw.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error(`Item ${i + 1} needs a positive amount in INR.`);
    const units = Math.max(1, Math.round(Number(raw.units) || 1));
    const category = normalizeCategory(raw.category);
    const rule = ruleFor(policy, category);
    const metro = isMetro(policy, raw.city);
    const limit = category === "hotel" && metro && rule.metroLimit ? rule.metroLimit : rule.limit;
    const per_unit = Math.round(amount / units);

    const problems: string[] = [];
    if (per_unit > limit) {
      const where = category === "hotel" ? (metro ? " (metro city)" : " (non-metro city)") : "";
      problems.push(`${inr(per_unit)} ${rule.unit} is above the ${inr(limit)} limit${where}`);
    }
    const cls = (raw.travel_class || "").toLowerCase().trim();
    if (category === "flight" && rule.allowedClass && cls && !cls.includes(rule.allowedClass)) {
      problems.push(`${raw.travel_class} class is not allowed; policy allows ${rule.allowedClass} only`);
    }

    return {
      category,
      description: String(raw.description || rule.label).slice(0, 200),
      vendor: raw.vendor ? String(raw.vendor).slice(0, 120) : null,
      city: raw.city ? String(raw.city).slice(0, 80) : null,
      amount: Math.round(amount),
      units,
      unit: rule.unit,
      travel_class: raw.travel_class ? String(raw.travel_class) : null,
      date: raw.date ? String(raw.date).slice(0, 40) : null,
      per_unit,
      limit,
      within_policy: problems.length === 0,
      violation: problems.length ? problems.join("; ") : null,
      approved_amount: null,
    };
  });

  const total = checked.reduce((s, it) => s + it.amount, 0);
  const reasons: string[] = checked
    .filter((it) => !it.within_policy)
    .map((it) => `${it.description}: ${it.violation}`);
  if (total > policy.autoApproveLimit) {
    reasons.push(`Total ${inr(total)} is above the ${inr(policy.autoApproveLimit)} auto-approve limit`);
  }
  return { items: checked, total, reasons, needsApproval: reasons.length > 0 };
}

export function policySummary(p: Policy) {
  const lines = p.rules.map((r) => {
    let s = `- ${r.label} (category "${r.category}"): up to ${inr(r.limit)} ${r.unit}`;
    if (r.metroLimit) s += `; up to ${inr(r.metroLimit)} ${r.unit} in metro cities`;
    if (r.allowedClass) s += `; ${r.allowedClass} class only`;
    return s;
  });
  return [
    `${p.company} spend policy (enforced by Leash):`,
    ...lines,
    `- Any request with a total above ${inr(p.autoApproveLimit)}, or with any item over its limit, needs manager approval.`,
    `- Requests fully within policy and at or under ${inr(p.autoApproveLimit)} are auto-approved.`,
    `- Metro cities: ${p.metroCities.map((c) => c.replace(/\b\w/g, (ch) => ch.toUpperCase())).join(", ")}.`,
  ].join("\n");
}

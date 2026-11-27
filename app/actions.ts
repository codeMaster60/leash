"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { decide, getPolicy, savePolicy } from "@/lib/store";
import type { Policy } from "@/lib/policy";

function num(v: FormDataEntryValue | null): number | null {
  if (v == null || String(v).trim() === "") return null;
  const n = Number(String(v).replace(/[,₹\s]/g, ""));
  return Number.isFinite(n) ? n : null;
}

export async function decideAction(form: FormData) {
  const id = String(form.get("id"));
  const decision = String(form.get("decision")) as "approve" | "reject" | "reopen";
  const count = Number(form.get("count") || 0);
  const approved: (number | null)[] = [];
  for (let i = 0; i < count; i++) approved.push(num(form.get(`approved_${i}`)));
  await decide(id, {
    decision,
    approved,
    note: String(form.get("note") || ""),
    by: String(form.get("by") || "Finance Manager"),
  });
  revalidatePath("/");
  revalidatePath(`/requests/${id}`);
  redirect(`/requests/${id}`);
}

export async function savePolicyAction(form: FormData) {
  const p: Policy = await getPolicy();
  const next: Policy = {
    ...p,
    company: String(form.get("company") || p.company).slice(0, 80),
    autoApproveLimit: num(form.get("autoApproveLimit")) ?? p.autoApproveLimit,
    rules: p.rules.map((r) => ({
      ...r,
      limit: num(form.get(`limit_${r.category}`)) ?? r.limit,
      metroLimit: r.metroLimit != null ? (num(form.get(`metro_${r.category}`)) ?? r.metroLimit) : undefined,
    })),
  };
  await savePolicy(next);
  revalidatePath("/policy");
  redirect("/policy?saved=1");
}

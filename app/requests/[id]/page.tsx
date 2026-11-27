import Link from "next/link";
import { notFound } from "next/navigation";
import { getRequest, STATUS_LABEL } from "@/lib/store";
import { inr } from "@/lib/policy";
import { decideAction } from "@/app/actions";

export const dynamic = "force-dynamic";

const CAT: Record<string, string> = {
  flight: "Flight",
  hotel: "Hotel",
  meals: "Meals",
  local_transport: "Local transport",
  software: "Software",
  other: "Other",
};

function when(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await getRequest(id);
  if (!r) notFound();
  const editable = r.status === "pending";

  return (
    <>
      <p className="small" style={{ margin: "0 0 10px" }}>
        <Link href="/">← All requests</Link>
      </p>
      <div className="hero">
        <div>
          <span className="tag">{r.ref} · created by Claude for {r.employee}</span>
          <h1>{r.title}</h1>
          {r.purpose && <p className="sub" style={{ margin: 0 }}>{r.purpose}</p>}
        </div>
        <span className={`badge b-${r.status}`} style={{ fontSize: 14, padding: "6px 14px" }}>
          {STATUS_LABEL[r.status]}
        </span>
      </div>

      <div className="two">
        <div className="stack">
          {r.status === "pending" && r.reasons.length > 0 && (
            <div className="callout">
              <strong>Why Leash sent this to you</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                {r.reasons.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </div>
          )}
          {r.status === "auto_approved" && (
            <div className="callout ok">Every item is within policy and under the auto-approve limit, so Leash approved it automatically.</div>
          )}
          {r.justification && (
            <div className="callout info">
              <strong>Employee&apos;s justification</strong>
              <div>{r.justification}</div>
            </div>
          )}

          <form action={decideAction} className="card" style={{ padding: 0 }}>
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="count" value={r.items.length} />
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Policy check</th>
                  <th className="num">Requested</th>
                  <th className="num">{editable ? "Approve up to" : "Approved"}</th>
                </tr>
              </thead>
              <tbody>
                {r.items.map((it, i) => (
                  <tr key={i}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{it.description}</div>
                      <div className="muted small">
                        {CAT[it.category]}
                        {it.vendor && <> · {it.vendor}</>}
                        {it.city && <> · {it.city}</>}
                        {it.date && <> · {it.date}</>}
                        {it.units > 1 && <> · {inr(it.per_unit)} {it.unit}</>}
                      </div>
                    </td>
                    <td>
                      {it.within_policy ? (
                        <span className="badge b-ok">Within policy</span>
                      ) : (
                        <>
                          <span className="badge b-over">Over policy</span>
                          <div className="small muted" style={{ marginTop: 4 }}>{it.violation}</div>
                        </>
                      )}
                    </td>
                    <td className="num">{inr(it.amount)}</td>
                    <td className="num">
                      {editable ? (
                        <input
                          type="number"
                          name={`approved_${i}`}
                          defaultValue={it.within_policy ? it.amount : Math.min(it.amount, it.limit * it.units)}
                          min={0}
                          step={100}
                          aria-label={`Approved amount for ${it.description}`}
                        />
                      ) : it.approved_amount == null ? (
                        "—"
                      ) : (
                        inr(it.approved_amount)
                      )}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={2} style={{ fontWeight: 700 }}>Total</td>
                  <td className="num" style={{ fontWeight: 700 }}>{inr(r.total_requested)}</td>
                  <td className="num" style={{ fontWeight: 700 }}>
                    {r.total_approved == null ? (editable ? "" : "—") : inr(r.total_approved)}
                  </td>
                </tr>
              </tbody>
            </table>

            <div style={{ padding: 16, borderTop: "1px solid var(--line)" }}>
              {editable ? (
                <>
                  <p className="small muted" style={{ marginTop: 0 }}>
                    Over-policy items start at the policy limit. Change any amount, then approve. The employee&apos;s Claude can
                    only spend up to what you approve here.
                  </p>
                  <div className="row" style={{ alignItems: "flex-start", marginBottom: 12 }}>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <label htmlFor="note">Note to employee (optional)</label>
                      <textarea id="note" name="note" placeholder="e.g. Approved, but book by Friday to keep the rate." />
                    </div>
                    <div>
                      <label htmlFor="by">Your name</label>
                      <input id="by" type="text" name="by" defaultValue="Finance Manager" />
                    </div>
                  </div>
                  <div className="row">
                    <button className="btn green" name="decision" value="approve">Approve</button>
                    <button className="btn red" name="decision" value="reject">Reject</button>
                  </div>
                </>
              ) : (
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span className="small muted">
                    {r.decided_by ? <>Decided by {r.decided_by}{r.decided_at && <> · {when(r.decided_at)}</>}</> : "Decided by Leash policy"}
                    {r.manager_note && <> · &ldquo;{r.manager_note}&rdquo;</>}
                  </span>
                  <button className="btn" name="decision" value="reopen">Reopen &amp; edit</button>
                </div>
              )}
            </div>
          </form>
        </div>

        <div className="card">
          <h2>Activity</h2>
          <ul className="timeline">
            {r.activity.map((a, i) => (
              <li key={i}>
                <span className="who">{a.actor}</span> <span className="muted small">· {when(a.at)}</span>
                <div>{a.text}</div>
              </li>
            ))}
          </ul>
          <p className="small muted" style={{ marginBottom: 0 }}>
            The employee can ask Claude &ldquo;Is {r.ref} approved?&rdquo; at any time. Claude reads the status from Leash.
          </p>
        </div>
      </div>
    </>
  );
}

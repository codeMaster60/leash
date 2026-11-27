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
    <div className="wrap">
      <Link href="/" className="back">← All requests</Link>
      <div className="head">
        <div>
          <span className="eyebrow"><span className="pip" /> {r.ref} · Sent by Claude for {r.employee}</span>
          <h1>{r.title}</h1>
          {r.purpose && <p className="lead">{r.purpose}</p>}
        </div>
        <span className={`badge big b-${r.status}`}>{STATUS_LABEL[r.status]}</span>
      </div>

      <div className="two">
        <div className="stack">
          {r.status === "pending" && r.reasons.length > 0 && (
            <div className="note warn">
              <div className="nt">Why this landed on your desk</div>
              <ul>
                {r.reasons.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            </div>
          )}
          {r.status === "auto_approved" && (
            <div className="note ok">
              <div className="nt">Auto-approved</div>
              Everything&apos;s within policy and under the limit. Leash approved it, and nobody had to chase anyone.
            </div>
          )}
          {r.justification && (
            <div className="note info">
              <div className="nt">What they said</div>
              {r.justification}
            </div>
          )}

          <form action={decideAction} className="card">
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="count" value={r.items.length} />
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Policy check</th>
                  <th className="num">Asked</th>
                  <th className="num">{editable ? "Approve up to" : "Approved"}</th>
                </tr>
              </thead>
              <tbody>
                {r.items.map((it, i) => (
                  <tr key={i}>
                    <td>
                      <div className="t-title">{it.description}</div>
                      <div className="t-meta">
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
                          <div className="why">{it.violation}</div>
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
                          max={it.amount}
                          step={1}
                          aria-label={`Approved amount for ${it.description}`}
                        />
                      ) : it.approved_amount == null ? "—" : inr(it.approved_amount)}
                    </td>
                  </tr>
                ))}
                <tr className="total">
                  <td colSpan={2}>Total</td>
                  <td className="num">{inr(r.total_requested)}</td>
                  <td className="num">{r.total_approved == null ? (editable ? "" : "—") : inr(r.total_approved)}</td>
                </tr>
              </tbody>
            </table>

            <div className="decide">
              {editable ? (
                <>
                  <p className="small muted" style={{ marginTop: 0 }}>
                    Over-policy items start at the limit. Change anything, then approve. Their Claude can&apos;t spend a rupee
                    more than what you set here.
                  </p>
                  <div className="row" style={{ alignItems: "flex-start", marginBottom: 14 }}>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <label htmlFor="note">Note for them (optional)</label>
                      <textarea id="note" name="note" placeholder="e.g. Approved. Just book it by Friday so the rate holds." />
                    </div>
                    <div>
                      <label htmlFor="by">Your name</label>
                      <input id="by" type="text" name="by" defaultValue="Finance Manager" />
                    </div>
                  </div>
                  <div className="row">
                    <button className="btn go" name="decision" value="approve">Approve</button>
                    <button className="btn no" name="decision" value="reject">Reject</button>
                  </div>
                </>
              ) : (
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span className="small muted">
                    {r.decided_by ? <>Decided by {r.decided_by}{r.decided_at && <> · {when(r.decided_at)}</>}</> : "Decided by Leash policy"}
                    {r.manager_note && <> · &ldquo;{r.manager_note}&rdquo;</>}
                  </span>
                  <button className="btn sm" name="decision" value="reopen">Reopen &amp; edit</button>
                </div>
              )}
            </div>
          </form>
        </div>

        <div className="card pad">
          <h3>What happened</h3>
          <ul className="timeline">
            {r.activity.map((a, i) => (
              <li key={i}>
                <span className="who">{a.actor}</span> <span className="muted small">· {when(a.at)}</span>
                <div>{a.text}</div>
              </li>
            ))}
          </ul>
          <p className="small muted" style={{ marginBottom: 0 }}>
            They can just ask Claude, &ldquo;Is {r.ref} approved?&rdquo; and it checks right here.
          </p>
        </div>
      </div>
    </div>
  );
}

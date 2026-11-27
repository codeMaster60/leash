import Link from "next/link";
import { getPolicy, listRequests, STATUS_LABEL } from "@/lib/store";
import { inr } from "@/lib/policy";

export const dynamic = "force-dynamic";

function ago(iso: string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

export default async function Home() {
  const [requests, policy] = await Promise.all([listRequests(), getPolicy()]);
  const pending = requests.filter((r) => r.status === "pending");
  const auto = requests.filter((r) => r.status === "auto_approved");
  const committed = requests
    .filter((r) => r.status === "approved" || r.status === "auto_approved")
    .reduce((s, r) => s + (r.total_approved ?? 0), 0);
  const saved = requests
    .filter((r) => r.status === "approved" || r.status === "rejected")
    .reduce((s, r) => s + (r.total_requested - (r.total_approved ?? 0)), 0);

  return (
    <>
      <div className="hero">
        <div>
          <span className="tag">{policy.company} · demo workspace</span>
          <h1>Spend requests</h1>
          <p className="sub" style={{ margin: 0 }}>
            Your team plans trips and purchases in Claude. Leash checks every plan against your policy before any money is spent.
          </p>
        </div>
        <div className="row">
          <Link className="btn" href="/policy">Edit policy</Link>
          <Link className="btn primary" href="/connect">Connect Claude</Link>
        </div>
      </div>

      <div className="grid4">
        <div className="card stat">
          <div className="label">Waiting for you</div>
          <div className="value">{pending.length}</div>
        </div>
        <div className="card stat">
          <div className="label">Auto-approved by policy</div>
          <div className="value">{auto.length}</div>
        </div>
        <div className="card stat">
          <div className="label">Spend approved before it happened</div>
          <div className="value">{inr(committed)}</div>
        </div>
        <div className="card stat">
          <div className="label">Saved by manager edits</div>
          <div className="value">{inr(saved)}</div>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <table>
          <thead>
            <tr>
              <th>Request</th>
              <th className="hide-sm">Employee</th>
              <th>Status</th>
              <th className="num">Requested</th>
              <th className="num hide-sm">Approved</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">No requests yet. Connect Claude and ask it to plan a trip.</td>
              </tr>
            )}
            {requests.map((r) => (
              <tr key={r.id} className="click">
                <td>
                  <Link href={`/requests/${r.id}`} style={{ fontWeight: 600 }}>
                    {r.title}
                  </Link>
                  <div className="muted small">
                    {r.ref} · {ago(r.created_at)}
                    {r.status === "pending" && r.reasons.length > 0 && <> · {r.reasons.length} policy flag{r.reasons.length > 1 ? "s" : ""}</>}
                  </div>
                </td>
                <td className="hide-sm">{r.employee}</td>
                <td>
                  <span className={`badge b-${r.status}`}>{STATUS_LABEL[r.status]}</span>
                </td>
                <td className="num">{inr(r.total_requested)}</td>
                <td className="num hide-sm">{r.total_approved == null ? "—" : inr(r.total_approved)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

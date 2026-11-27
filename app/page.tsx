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
      <section className="hero-dark">
        <div className="wrap">
          <span className="eyebrow"><span className="pip" /> Spend policy for your team&apos;s AI</span>
          <h1>
            Your team&apos;s Claude plans the spend. <span className="hl">Leash decides.</span>
          </h1>
          <p className="lead">
            Your team already plans trips in Claude. Picks hotels in Claude. Compares tools in Claude.
            <br />
            Here&apos;s the thing &mdash; Claude has never read your policy. Leash puts it right there. Before the first rupee moves.
          </p>
          <div className="cta">
            <Link className="btn white" href="/connect">Connect Claude →</Link>
            <Link className="btn ghost-dark" href="/policy">See the policy</Link>
          </div>
          <div className="flow">
            <div>
              <div className="n">01 · Claude plans</div>
              <div className="t">Ask Claude to plan a trip.</div>
              <p>It reads your policy before it plans anything. So the plan starts inside the rules &mdash; not outside them.</p>
            </div>
            <div>
              <div className="n">02 · Leash checks</div>
              <div className="t">Every item, every time.</div>
              <p>Fixed rules. To the rupee. Within policy? Approved on the spot. Nobody chases anybody.</p>
            </div>
            <div>
              <div className="n">03 · You decide</div>
              <div className="t">Only what needs you.</div>
              <p>Only what crosses the line lands on your desk. Edit. Approve. Done. Their Claude knows instantly.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap section">
        <div className="why-band">
          <div>
            <div className="k">Today</div>
            &ldquo;Find me a hotel near BKC.&rdquo; Claude finds a great one. You book it.
          </div>
          <div>
            <div className="k">Three weeks later</div>
            Policy says &#8377;6,000 a night. It was &#8377;8,500. Claim rejected.
          </div>
          <div>
            <div className="k">The fix</div>
            Rules first. Spend second. That&apos;s the entire design of Leash.
          </div>
        </div>

        <div className="head" id="requests">
          <div>
            <span className="eyebrow"><span className="pip" /> {policy.company} · Demo workspace</span>
            <h2>Requests</h2>
            <p className="muted small" style={{ margin: 0 }}>Everything your team&apos;s Claude has sent over &mdash; newest first.</p>
          </div>
          <Link className="btn" href="/policy">Edit policy</Link>
        </div>

        <div className="stats">
          <div className="stat accent">
            <div className="k">Waiting on you</div>
            <div className="v">{pending.length}</div>
          </div>
          <div className="stat">
            <div className="k">Auto-approved</div>
            <div className="v">{auto.length}</div>
          </div>
          <div className="stat">
            <div className="k">Approved before it was spent</div>
            <div className="v">{inr(committed)}</div>
          </div>
          <div className="stat">
            <div className="k">Saved by your decisions</div>
            <div className="v">{inr(saved)}</div>
          </div>
        </div>

        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Request</th>
                <th className="hide-sm">Who</th>
                <th>Status</th>
                <th className="num">Asked</th>
                <th className="num hide-sm">Approved</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted">Quiet in here. Connect Claude, ask it to plan a trip, and watch it land.</td>
                </tr>
              )}
              {requests.map((r) => (
                <tr key={r.id} className="click">
                  <td>
                    <Link href={`/requests/${r.id}`} className="t-title">{r.title}</Link>
                    <div className="t-meta">
                      {r.ref} · {ago(r.created_at)}
                      {r.status === "pending" && r.reasons.length > 0 && <> · {r.reasons.length} flag{r.reasons.length > 1 ? "s" : ""}</>}
                    </div>
                  </td>
                  <td className="hide-sm">{r.employee}</td>
                  <td><span className={`badge b-${r.status}`}>{STATUS_LABEL[r.status]}</span></td>
                  <td className="num">{inr(r.total_requested)}</td>
                  <td className="num hide-sm">{r.total_approved == null ? "—" : inr(r.total_approved)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

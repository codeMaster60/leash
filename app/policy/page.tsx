import { getPolicy } from "@/lib/store";
import { savePolicyAction } from "@/app/actions";

export const dynamic = "force-dynamic";

const cap = (s: string) => s.replace(/\b\w/g, (ch) => ch.toUpperCase());

export default async function PolicyPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const [policy, sp] = await Promise.all([getPolicy(), searchParams]);
  return (
    <div className="wrap section">
      <div className="head">
        <div>
          <span className="eyebrow"><span className="pip" /> Set once by finance</span>
          <h1>Your rules</h1>
          <p className="lead">
            Write them once. Every Claude on your team reads them before it plans a thing.
            <br />
            Then Leash checks each request, to the rupee. No AI gets to talk its way past a limit.
          </p>
        </div>
      </div>

      {sp.saved && (
        <div className="note ok" style={{ marginBottom: 14 }}>
          <div className="nt">Saved</div>
          Saved. Every Claude on your team follows this from the very next request.
        </div>
      )}

      <form action={savePolicyAction} className="card">
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Limit</th>
              <th>Metro-city limit</th>
              <th className="hide-sm">Also</th>
            </tr>
          </thead>
          <tbody>
            {policy.rules.map((r) => (
              <tr key={r.category}>
                <td className="t-title">{r.label}</td>
                <td>
                  <span className="mono small">₹</span>{" "}
                  <input type="number" name={`limit_${r.category}`} defaultValue={r.limit} min={0} step={1} />{" "}
                  <span className="muted small">{r.unit}</span>
                </td>
                <td>
                  {r.metroLimit != null ? (
                    <>
                      <span className="mono small">₹</span>{" "}
                      <input type="number" name={`metro_${r.category}`} defaultValue={r.metroLimit} min={0} step={1} />{" "}
                      <span className="muted small">{r.unit}</span>
                    </>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td className="hide-sm muted small">{r.allowedClass ? `${cap(r.allowedClass)} class only` : ""}</td>
              </tr>
            ))}
            <tr>
              <td className="t-title">Auto-approve up to</td>
              <td colSpan={3}>
                <span className="mono small">₹</span>{" "}
                <input type="number" name="autoApproveLimit" defaultValue={policy.autoApproveLimit} min={0} step={1} />{" "}
                <span className="muted small">Within policy and under this? Approved instantly. Anything else comes to you.</span>
              </td>
            </tr>
            <tr>
              <td className="t-title">Company</td>
              <td colSpan={3}>
                <input type="text" name="company" defaultValue={policy.company} style={{ width: 260 }} />
              </td>
            </tr>
          </tbody>
        </table>
        <div className="decide row" style={{ justifyContent: "space-between" }}>
          <span className="small muted">Metro cities: {policy.metroCities.map(cap).join(", ")}</span>
          <button className="btn solid">Save policy</button>
        </div>
      </form>
    </div>
  );
}

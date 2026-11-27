import { getPolicy } from "@/lib/store";
import { savePolicyAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function PolicyPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const [policy, sp] = await Promise.all([getPolicy(), searchParams]);
  return (
    <>
      <span className="tag">Set once by finance</span>
      <h1>Spend policy</h1>
      <p className="sub">
        Your team&apos;s Claude reads these rules live from Leash before it plans anything. Leash then checks every request against
        them with fixed rules, so the AI can&apos;t talk its way past a limit.
      </p>
      {sp.saved && (
        <div className="callout ok" style={{ marginBottom: 18 }}>
          Policy saved. Every Claude connected to Leash uses it from the next request.
        </div>
      )}
      <form action={savePolicyAction} className="card" style={{ padding: 0 }}>
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Limit</th>
              <th>Metro-city limit</th>
              <th className="hide-sm">Other rules</th>
            </tr>
          </thead>
          <tbody>
            {policy.rules.map((r) => (
              <tr key={r.category}>
                <td style={{ fontWeight: 600 }}>{r.label}</td>
                <td>
                  ₹ <input type="number" name={`limit_${r.category}`} defaultValue={r.limit} min={0} step={100} />{" "}
                  <span className="muted small">{r.unit}</span>
                </td>
                <td>
                  {r.metroLimit != null ? (
                    <>
                      ₹ <input type="number" name={`metro_${r.category}`} defaultValue={r.metroLimit} min={0} step={100} />{" "}
                      <span className="muted small">{r.unit}</span>
                    </>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td className="hide-sm muted small">{r.allowedClass ? `${r.allowedClass[0].toUpperCase()}${r.allowedClass.slice(1)} class only` : ""}</td>
              </tr>
            ))}
            <tr>
              <td style={{ fontWeight: 600 }}>Auto-approve limit</td>
              <td colSpan={3}>
                ₹ <input type="number" name="autoApproveLimit" defaultValue={policy.autoApproveLimit} min={0} step={500} />{" "}
                <span className="muted small">Requests within policy and at or below this total are approved automatically. Anything else goes to a manager.</span>
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600 }}>Company name</td>
              <td colSpan={3}>
                <input type="text" name="company" defaultValue={policy.company} style={{ width: 260 }} />
              </td>
            </tr>
          </tbody>
        </table>
        <div style={{ padding: 16, borderTop: "1px solid var(--line)" }} className="row">
          <button className="btn primary">Save policy</button>
          <span className="small muted">
            Metro cities: {policy.metroCities.map((c) => c.replace(/\b\w/g, (ch) => ch.toUpperCase())).join(", ")}
          </span>
        </div>
      </form>
    </>
  );
}

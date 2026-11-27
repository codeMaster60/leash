import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export default async function ConnectPage() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/api/mcp`;

  return (
    <>
      <span className="tag">2 minutes</span>
      <h1>Connect Leash to Claude</h1>
      <p className="sub">
        Leash has no AI of its own. Your team&apos;s own Claude does the planning and Leash enforces the rules, so you never pay
        for AI twice.
      </p>

      <div className="two">
        <div className="stack">
          <div className="card">
            <h2>Connector URL</h2>
            <code className="code codebox">{url}</code>
          </div>
          <div className="card">
            <h2>Steps</h2>
            <ol className="steps">
              <li>
                In Claude, open <strong>Settings → Connectors</strong> and click <strong>Add custom connector</strong>.
              </li>
              <li>
                Name it <strong>Leash</strong>, paste the URL above, and click <strong>Add</strong>. No login is needed for this demo
                workspace.
              </li>
              <li>
                In a new chat, open the <strong>+</strong> menu (or the tools menu), make sure <strong>Leash</strong> is switched on,
                and ask Claude to plan something.
              </li>
              <li>
                Come back to <a href="/">Requests</a> to see what Claude created, then edit and approve it.
              </li>
            </ol>
          </div>
        </div>
        <div className="card">
          <h2>Try asking Claude</h2>
          <div className="prompt">I&apos;m Sai from Product. Plan my client visit to Mumbai next Tuesday and Wednesday from Hyderabad, and submit it to Leash.</div>
          <div className="prompt">We need Notion for 8 people on the ops team. Check our policy and raise a request in Leash.</div>
          <div className="prompt">[Attach a hotel screenshot] Can I book this for my Delhi trip? Submit it to Leash.</div>
          <div className="prompt">Is LSH-1004 approved yet? How much can I spend on the hotel?</div>
          <p className="small muted" style={{ marginBottom: 0 }}>
            Claude reads the policy from Leash, plans within it, and submits the request. Leash decides: auto-approve or send to the
            manager.
          </p>
        </div>
      </div>
    </>
  );
}

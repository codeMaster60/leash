import Link from "next/link";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export default async function ConnectPage() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/api/mcp`;

  return (
    <div className="wrap section">
      <div className="head">
        <div>
          <span className="eyebrow"><span className="pip" /> Takes 2 minutes</span>
          <h1>Plug Leash into Claude</h1>
          <p className="lead">
            Leash has no AI of its own &mdash; on purpose.
            <br />
            Your team&apos;s Claude does the thinking. Leash keeps the rules. You don&apos;t pay for AI twice.
          </p>
        </div>
      </div>

      <div className="two">
        <div className="stack">
          <div className="card pad">
            <h3>Connector URL</h3>
            <code className="code">{url}</code>
          </div>
          <div className="card pad">
            <h3>Steps</h3>
            <ol className="steps">
              <li>In Claude, open <strong>Settings → Connectors</strong> and click <strong>Add custom connector</strong>.</li>
              <li>Name it <strong>Leash</strong>, paste the URL above, and click <strong>Add</strong>. No login is needed for this demo workspace.</li>
              <li>Start a new chat, switch Leash on from the <strong>+</strong> menu, and ask Claude to plan something.</li>
              <li>Come back to <Link href="/#requests" className="link">Requests</Link>. It&apos;s already there. Waiting on you.</li>
            </ol>
          </div>
        </div>
        <div className="card pad">
          <h3>Try asking Claude</h3>
          <div className="prompt">I&apos;m Sai from Product. Plan my client visit to Mumbai next Tuesday and Wednesday, from Hyderabad. Hotel near BKC, please. Send it to Leash.</div>
          <div className="prompt">The ops team needs Notion for 8 people. Check our policy and raise it in Leash.</div>
          <div className="prompt">[Hotel screenshot] Can I book this for my Delhi trip? Put it in Leash.</div>
          <div className="prompt">Is LSH-1004 approved yet? How much can I spend on the hotel?</div>
        </div>
      </div>
    </div>
  );
}

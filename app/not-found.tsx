import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap section">
      <span className="eyebrow"><span className="pip" /> 404</span>
      <h1>Nothing on this leash.</h1>
      <p className="lead">That request doesn&apos;t exist. Or the link is off by a digit &mdash; happens.</p>
      <p style={{ marginTop: 24 }}>
        <Link className="btn solid" href="/">Back to requests</Link>
      </p>
    </div>
  );
}

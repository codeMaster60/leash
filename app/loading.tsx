// Shown the moment a link is clicked, while the server fetches the page.
export default function Loading() {
  return (
    <div className="wrap section" aria-busy="true" aria-label="Loading">
      <div className="sk sk-eyebrow" />
      <div className="sk sk-h1" />
      <div className="sk sk-lead" />
      <div className="sk sk-card" />
    </div>
  );
}

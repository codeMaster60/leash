import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Leash: spend policy for your team's AI",
  description: "Claude plans. Leash decides. Spend policy that works inside your team's AI.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <div className="wrap">
            <Link href="/" className="logo">
              <span className="dot">L</span> Leash
            </Link>
            <nav>
              <Link href="/">Requests</Link>
              <Link href="/policy">Policy</Link>
              <Link href="/connect">Connect Claude</Link>
            </nav>
          </div>
        </header>
        <main>
          <div className="wrap">{children}</div>
        </main>
        <footer>Claude plans. Leash decides. · Leash has no AI inside: every decision is a fixed rule you control.</footer>
      </body>
    </html>
  );
}

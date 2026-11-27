import type { Metadata } from "next";
import Link from "next/link";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Logo } from "./Logo";
import { Nav } from "./Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "Leash: spend policy for your team's AI",
  description: "Your team's Claude plans the spend. Leash decides. No AI inside, just your rules.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <header className="top">
          <div className="wrap">
            <Link href="/" aria-label="Leash home">
              <Logo />
            </Link>
            <Nav />
          </div>
        </header>
        <main>{children}</main>
        <footer>
          <div className="wrap">
            <Logo />
            <span className="mono">Claude plans. Leash decides. No AI inside.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

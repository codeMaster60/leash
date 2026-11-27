"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Nav() {
  const path = usePathname() || "/";
  const onRequests = path === "/" || path.startsWith("/requests");
  const on = (p: string) => path === p || path.startsWith(p + "/");

  return (
    <nav>
      <Link className={`nl ${onRequests ? "on" : ""}`} href="/#requests" aria-current={onRequests ? "page" : undefined}>
        Requests
      </Link>
      <Link className={`nl ${on("/policy") ? "on" : ""}`} href="/policy" aria-current={on("/policy") ? "page" : undefined}>
        Policy
      </Link>
      <Link className={`btn solid sm ${on("/connect") ? "on" : ""}`} href="/connect">
        Connect Claude
      </Link>
    </nav>
  );
}

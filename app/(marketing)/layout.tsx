import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getSession } from "@/lib/auth/session";
import type { SessionUser } from "@/types";

export default async function MarketingLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();

  const user: SessionUser | null = session?.user
    ? {
        id: session.user.id,
        name: session.user.name ?? session.user.email ?? "User",
        email: session.user.email ?? "",
        image: session.user.image ?? null,
        role: session.user.role,
      }
    : null;

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader user={user} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

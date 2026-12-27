import type { Metadata } from "next";
import type { Route } from "next";

import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your HireFlow account.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  // Only allow same-origin relative paths to prevent open redirects.
  const nextPath: Route =
    next?.startsWith("/") && !next.startsWith("//")
      ? (next as Route)
      : "/dashboard";

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back
        </h1>
        <p className="text-sm text-muted-foreground">
          Sign in to continue to your HireFlow workspace.
        </p>
      </div>

      <SignInForm nextPath={nextPath} />
    </div>
  );
}

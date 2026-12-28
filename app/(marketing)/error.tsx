"use client";

import Link from "next/link";
import { CircleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Catches errors thrown while loading a route segment (server-side failures)
 * and lets the user retry without a full page reload.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-md space-y-4 rounded-xl border bg-card p-8 text-center shadow-sm">
        <CircleAlert
          className="mx-auto size-8 text-destructive"
          aria-hidden="true"
        />
        <h1 className="text-xl font-semibold tracking-tight">
          We couldn&apos;t load this page
        </h1>
        <p className="text-sm text-muted-foreground">
          This usually means a configuration or database issue. Verify
          DATABASE_URL is reachable, then try again.
        </p>
        {error.digest ? (
          <p className="font-mono text-xs text-muted-foreground">
            Error ID: {error.digest}
          </p>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={reset} className="flex-1">
            Try again
          </Button>
          <Button asChild variant="outline" className="flex-1">
            <Link href="/">Go home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

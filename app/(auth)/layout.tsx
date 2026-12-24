import type { ReactNode } from "react";
import { Briefcase, ShieldCheck, Sparkles } from "lucide-react";

import { Logo } from "@/components/logo";

const highlights = [
  {
    icon: Briefcase,
    title: "One workspace",
    description: "Publish roles and manage applicants in the same place.",
  },
  {
    icon: ShieldCheck,
    title: "Secure accounts",
    description: "Hashed passwords and signed sessions by default.",
  },
  {
    icon: Sparkles,
    title: "Fast to start",
    description: "Create an account and apply to your first role in minutes.",
  },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-8 p-6 sm:p-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-md">{children}</div>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} HireFlow. All rights reserved.
        </p>
      </div>

      <aside className="hidden border-l bg-muted/40 p-10 lg:flex lg:flex-col lg:justify-center">
        <div className="mx-auto w-full max-w-md space-y-8">
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold tracking-tight">
              HireFlow keeps the hiring loop in one place.
            </h2>
            <p className="text-muted-foreground">
              Post roles, collect resumes and move candidates through a clear
              pipeline — with a foundation built for teams, not demos.
            </p>
          </div>

          <ul className="space-y-4">
            {highlights.map((item) => (
              <li key={item.title} className="flex gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-background text-primary shadow-xs">
                  <item.icon className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  FileText,
  LineChart,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const features = [
  {
    icon: Search,
    title: "Structured job posts",
    description:
      "Publish roles with validated fields — location, work mode, salary range and requirements — so candidates know exactly what to expect.",
  },
  {
    icon: FileText,
    title: "Resume management",
    description:
      "Candidates upload a resume once and reuse it across applications. Files are stored in Supabase Storage, never in the database.",
  },
  {
    icon: Users,
    title: "Applicant pipeline",
    description:
      "Every application moves through submitted, reviewing, interview, offer and rejected with a single, auditable status change.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by default",
    description:
      "Credentials are hashed with bcrypt, sessions are signed JWTs, and every Server Action re-checks authorization on the server.",
  },
  {
    icon: LineChart,
    title: "Decision-ready data",
    description:
      "A typed database schema with indexes on the columns hiring teams filter by: status, company and publication date.",
  },
  {
    icon: BadgeCheck,
    title: "Validated end to end",
    description:
      "One Zod schema per form is shared by the browser and the server, so validation rules can never drift apart.",
  },
];

const stats = [
  { value: "2 account types", label: "Candidates and employers" },
  { value: "Type-safe", label: "Database, validation and actions" },
  { value: "Self-hosted", label: "Any PostgreSQL 15+ instance" },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b bg-linear-to-b from-accent/50 via-background to-background">
        <div className="container-page py-20 sm:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="outline" className="mb-6 bg-background/70">
              <span className="size-1.5 rounded-full bg-success" />
              Foundation release
            </Badge>

            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Hiring, without the busywork
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg text-pretty text-muted-foreground">
              HireFlow brings job publishing, resume uploads and applicant
              tracking into one focused workspace — built for teams that would
              rather talk to people than update spreadsheets.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/sign-up">
                  Create your free account
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/sign-in">Sign in</Link>
              </Button>
            </div>
          </div>

          <dl className="mx-auto mt-16 grid max-w-3xl gap-6 sm:grid-cols-3">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border bg-card/60 p-5 text-center"
              >
                <dt className="text-sm font-semibold">{stat.value}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">
                  {stat.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container-page py-20 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Everything the hiring loop needs
          </h2>
          <p className="mt-4 text-muted-foreground">
            A deliberately small surface area, implemented properly: typed
            schema, server-side validation and accessible components.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="gap-4 py-6">
              <CardHeader className="gap-3">
                <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <feature.icon className="size-5" aria-hidden="true" />
                </span>
                <CardTitle>{feature.title}</CardTitle>
                <CardDescription>{feature.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <Separator />

      <section className="container-page py-20 sm:py-24">
        <div className="rounded-2xl border bg-card p-10 text-center shadow-sm sm:p-16">
          <Briefcase
            className="mx-auto size-10 text-primary"
            aria-hidden="true"
          />
          <h2 className="mt-6 text-3xl font-semibold tracking-tight">
            Start with a solid foundation
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            The project is wired end to end: PostgreSQL and Drizzle, Auth.js
            sessions, Supabase Storage, Zod validation and centralized error
            handling.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/sign-up">Create an account</Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="/dashboard">
                Go to dashboard
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

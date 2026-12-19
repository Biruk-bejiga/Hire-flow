"use server";

import { eq } from "drizzle-orm";

import { signIn } from "@/lib/auth";
import { hashPassword } from "@/lib/auth/password";
import { db, schema } from "@/lib/db";
import { AppError, withAction } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { signUpSchema, type SignUpInput } from "@/lib/validations/auth";

export type SignUpOutput = { userId: string };

/**
 * Create an account and sign the user in.
 *
 * Always returns an `ActionResult`: validation failures come back as field
 * errors, duplicate e-mails as a field-level `CONFLICT`.
 */
export const signUpAction = withAction<SignUpInput, SignUpOutput>(
  async (input) => {
    const { name, email, password, role } = signUpSchema.parse(input);

    const [existing] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1);

    if (existing) {
      throw new AppError("CONFLICT", "An account with this email already exists.", {
        fieldErrors: { email: ["An account with this email already exists."] },
      });
    }

    const passwordHash = await hashPassword(password);

    const [created] = await db
      .insert(schema.users)
      .values({ name, email, passwordHash, role })
      .returning({ id: schema.users.id });

    // Sign the new user in. `redirect: false` keeps the action free of thrown
    // redirect errors; the client navigates to the dashboard on success.
    try {
      await signIn("credentials", { email, password, redirect: false });
    } catch (error) {
      logger.error("Automatic sign-in after registration failed", error);
    }

    return { userId: created.id };
  },
  { action: "signUpAction" },
);


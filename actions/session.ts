"use server";

import { AuthError } from "next-auth";

import { signIn, signOut } from "@/lib/auth";
import { errors, withAction } from "@/lib/errors";
import { signInSchema, type SignInInput } from "@/lib/validations/auth";

/**
 * Credentials sign-in.
 *
 * `signIn` throws on invalid credentials, so the error is translated into a
 * typed `ActionResult` that the form can render inline.
 */
export const signInAction = withAction<SignInInput, undefined>(
  async (input) => {
    const { email, password } = signInSchema.parse(input);

    try {
      await signIn("credentials", { email, password, redirect: false });
    } catch (error) {
      if (error instanceof AuthError) {
        throw errors.validation(
          { email: ["Incorrect email or password."] },
          "Incorrect email or password.",
        );
      }
      throw error;
    }
  },
  { action: "signInAction" },
);

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { googleEnabled, signIn, signOut } from "@/auth";

export async function startGoogle() {
  if (!googleEnabled) redirect("/?error=GoogleUnavailable");
  try {
    await signIn("google", { redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/?error=GoogleSignIn");
    throw error;
  }
}

export async function leaveGoogle() {
  if (googleEnabled) await signOut({ redirect: false, redirectTo: "/" });
}

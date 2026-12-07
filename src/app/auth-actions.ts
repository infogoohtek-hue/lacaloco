"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { adminEnabled, adminProvider, authEnabled, googleEnabled, signIn, signOut } from "@/auth";

export async function startGoogle() {
  if (!googleEnabled) redirect("/?error=GoogleUnavailable");
  try {
    await signIn("google", { redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/?error=GoogleSignIn");
    throw error;
  }
}

export async function signInAdmin(_previous: string, form: FormData): Promise<string> {
  if (!adminEnabled) return "Chưa cấu hình tài khoản quản trị.";
  try {
    await signIn(adminProvider, {
      username: form.get("username"),
      password: form.get("password"),
      redirectTo: "/admin",
    });
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    return error.type === "CredentialsSignin" ? "Tên đăng nhập hoặc mật khẩu không đúng." : "Không thể đăng nhập. Vui lòng thử lại.";
  }
  return "";
}

export async function leaveAccount() {
  if (authEnabled) await signOut({ redirect: false, redirectTo: "/" });
}

export async function leaveAdmin() {
  if (authEnabled) await signOut({ redirect: false, redirectTo: "/admin" });
  redirect("/admin");
}

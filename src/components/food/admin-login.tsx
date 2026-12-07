"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAdmin } from "@/app/auth-actions";
import { Button } from "@/components/ui/button";

export function AdminLogin({ enabled }: { enabled: boolean }) {
  const [error, action, pending] = useActionState(signInAdmin, "");

  return (
    <section className="panel form-card admin-login">
      <h1>Đăng nhập quản trị</h1>
      {enabled ? (
        <form action={action}>
          <fieldset disabled={pending}>
            <label>Tên đăng nhập <input className="field" name="username" autoComplete="username" maxLength={120} required /></label>
            <label>Mật khẩu <input className="field" name="password" type="password" autoComplete="current-password" maxLength={1024} required /></label>
            {error && <p className="signin-error" role="alert">{error}</p>}
            <Button type="submit" className="brand-button">{pending ? "Đang đăng nhập…" : "Đăng nhập"}</Button>
          </fieldset>
        </form>
      ) : <p className="muted">Chưa cấu hình tài khoản quản trị.</p>}
      <Link href="/" className="text-link">Về trang chủ</Link>
    </section>
  );
}

import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { leaveAdmin } from "@/app/auth-actions";
import { AdminLogin } from "@/components/food/admin-login";
import { AdminWorkspace } from "@/components/food/admin-workspace";
import { Button } from "@/components/ui/button";
import { adminEnabled } from "@/auth";
import { authenticatedAccount, isAdmin } from "@/lib/request-account";

export const metadata: Metadata = {
  title: "Quản trị | La Cà Lô Cồ",
  robots: { index: false, follow: false },
};

async function AdminContent() {
  await io();
  const account = await authenticatedAccount();
  if (!account || !isAdmin(account)) return <AdminLogin enabled={adminEnabled} />;

  return <>
    <header className="action-row">
      <Link href="/" className="text-link">Trang chủ</Link>
      <form action={leaveAdmin}>
        <Button type="submit" className="soft-button">Đăng xuất</Button>
      </form>
    </header>
    <AdminWorkspace />
  </>;
}

export default function AdminPage() {
  return (
    <div className="app-shell">
      <main className="app-main stack">
        <Suspense fallback={<p role="status">Đang kiểm tra phiên quản trị…</p>}>
          <AdminContent />
        </Suspense>
      </main>
    </div>
  );
}

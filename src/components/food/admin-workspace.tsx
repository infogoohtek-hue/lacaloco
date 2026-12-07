"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { appRequest } from "@/lib/app-client";
import type { AppData } from "@/lib/app-model";
import { AdminVenues } from "./admin-venues";
import type { RunAction } from "./common";
import { ModerationView } from "./submission-view";

export function AdminWorkspace() {
  const router = useRouter();
  const [data, setData] = useState<AppData>();
  const [view, setView] = useState<"venues" | "moderation">("venues");
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean }>();
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);

  useEffect(() => {
    const abort = new AbortController();
    void appRequest(undefined, abort.signal).then((result) => {
      if (!result.viewer.admin) throw new Error("Hãy đăng nhập lại bằng tài khoản quản trị.");
      setData(result);
    }).catch((error: unknown) => {
      if (!abort.signal.aborted) {
        setFeedback({ message: error instanceof Error ? error.message : "Không tải được dữ liệu.", error: true });
      }
    });
    return () => abort.abort();
  }, [retry]);

  const run: RunAction = async (action, message) => {
    if (saving.current) return false;
    saving.current = true;
    setBusy(true);
    setFeedback(undefined);
    try {
      const result = await appRequest(action);
      if (!result.viewer.admin) throw new Error("Hãy đăng nhập lại bằng tài khoản quản trị.");
      setData(result);
      if (message) setFeedback({ message });
      return true;
    } catch (error) {
      setFeedback({ message: error instanceof Error ? error.message : "Không lưu được thay đổi.", error: true });
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  const goHome = () => router.push("/");

  return <>
    {feedback && <p className={feedback.error ? "signin-error" : undefined} role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
    {!data ? (
      feedback ? <Button className="soft-button" onClick={() => {
        setFeedback(undefined);
        setRetry((attempt) => attempt + 1);
      }}>Thử lại</Button> : <p role="status">Đang tải dữ liệu quản trị…</p>
    ) : <>
      <nav className="action-row" aria-label="Chức năng quản trị">
        <Button className={view === "venues" ? "brand-button" : "soft-button"} aria-pressed={view === "venues"} onClick={() => setView("venues")}>Quán ăn</Button>
        <Button className={view === "moderation" ? "brand-button" : "soft-button"} aria-pressed={view === "moderation"} onClick={() => setView("moderation")}>Duyệt đóng góp</Button>
      </nav>
      {view === "venues"
        ? <AdminVenues venues={data.venues} run={run} busy={busy} onBack={goHome} />
        : <ModerationView items={data.moderation} run={run} onBack={goHome} />}
    </>}
  </>;
}

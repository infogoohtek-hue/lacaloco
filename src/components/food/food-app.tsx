"use client";

import { CalendarDays, Crown, Ellipsis, Heart, HelpCircle, ListChecks, LogOut, MapPin, Search, ShieldCheck, Sparkles, Star, UserRound, Utensils, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { leaveAccount } from "@/app/auth-actions";
import { Button } from "@/components/ui/button";
import { formatVietnamDay, freeSearchLimit, plusCost, plusDays, type AccountIdentity, type AppData, type SessionInfo, type SubmissionKind } from "@/lib/app-model";
import type { AppAction } from "@/lib/app-schema";
import { appRequest } from "@/lib/app-client";
import { migrateBrowserData } from "@/lib/browser-migration";
import { AdminVenues } from "./admin-venues";
import { Brand, displayDay, Empty, Intro, Modal, VenueList } from "./common";
import { Explore } from "./explore";
import { Landing } from "./landing";
import { PlansView, type PlanTab } from "./plans-view";
import { QuizView } from "./quiz-view";
import { ModerationView, SubmissionView } from "./submission-view";
import { VenueView } from "./venue-view";

type Page = "explore" | "quiz" | "saved" | "plans" | "submission" | "profile" | "moderation" | "venues-admin";
type ModalName = "menu" | "plus" | "help" | "location" | null;

const timeFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const nav = [
  { id: "explore", label: "Khám phá", icon: Search },
  { id: "quiz", label: "Quiz", icon: Sparkles },
  { id: "saved", label: "Đã lưu", icon: Heart },
  { id: "plans", label: "Hẹn", icon: CalendarDays },
  { id: "menu", label: "Thêm", icon: Ellipsis },
] as const;

const guestAccount: AccountIdentity = { id: "guest", name: "Khách la cà", guest: true };
const guestSession = "lacalo.guest";

async function loadProfile(identity: AccountIdentity, signal?: AbortSignal) {
  const data = await appRequest(identity.guest ? { type: "guest" } : undefined, signal);
  if (signal?.aborted) return data;
  return migrateBrowserData(data, identity.id).catch(() => data);
}

export function FoodApp() {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [active, setActive] = useState<{ identity: AccountIdentity; data: AppData } | null>(null);
  const [error, setError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [openingGuest, setOpeningGuest] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const response = await fetch("/api/viewer", { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error("Không kiểm tra được phiên đăng nhập.");
      const session: SessionInfo = await response.json();
      if (controller.signal.aborted) return;
      setSession(session);
      const identity = session.account ?? (session.guestEnabled && sessionStorage.getItem(guestSession) ? guestAccount : null);
      if (identity) {
        const data = await loadProfile(identity, controller.signal);
        if (!controller.signal.aborted) setActive({ identity, data });
      } else if (new URLSearchParams(location.search).has("error")) {
        setError("Không thể hoàn tất đăng nhập Google. Bạn hãy thử lại.");
      }
    }
    void load().catch((error: unknown) => {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Không mở được dữ liệu ứng dụng.");
    });
    return () => controller.abort();
  }, [loadAttempt]);

  async function enterGuest() {
    setOpeningGuest(true);
    try {
      const data = await loadProfile(guestAccount);
      sessionStorage.setItem(guestSession, "true");
      setError("");
      setActive({ identity: guestAccount, data });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Không mở được dữ liệu của khách.");
    } finally {
      setOpeningGuest(false);
    }
  }

  if (!active) {
    return <Landing data={session} error={error} busy={openingGuest} onGuest={enterGuest}
      retry={() => { setError(""); setLoadAttempt((count) => count + 1); }} />;
  }

  return <FoodWorkspace key={active.identity.id} initialData={active.data} onSignOut={async () => {
    if (!active.identity.guest) await leaveAccount();
    sessionStorage.removeItem(guestSession);
    window.history.replaceState(null, "", "/");
    setActive(null);
    setSession((current) => current && { ...current, account: null });
  }} />;
}

function FoodWorkspace({ initialData, onSignOut }: {
  initialData: AppData; onSignOut: () => Promise<void>;
}) {
  const [data, setData] = useState(initialData);
  const [page, setPage] = useState<Page>(initialData.viewer.answers ? "explore" : "quiz");
  const [detail, setDetail] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalName>(null);
  const [form, setForm] = useState<{ kind: SubmissionKind; venue: string }>({ kind: "venue", venue: "" });
  const [planTab, setPlanTab] = useState<PlanTab>("plans");
  const [planVenue, setPlanVenue] = useState("");
  const [{ clock, today }, setTime] = useState({ clock: "12:00", today: initialData.viewer.searchDay });
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [position, setPosition] = useState("");
  const [geoState, setGeoState] = useState("");
  const busyRef = useRef(false);

  useEffect(() => {
    function updateTime() {
      const now = new Date();
      setTime({ clock: timeFormat.format(now), today: formatVietnamDay(now) });
    }
    const timer = window.setInterval(updateTime, 30_000);
    const initial = window.setTimeout(updateTime, 0);
    window.addEventListener("focus", updateTime);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(initial);
      window.removeEventListener("focus", updateTime);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const run = async (action?: AppAction, message?: string) => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    try {
      setData(await appRequest(action));
      if (message) setNotice({ text: message, error: false });
      return true;
    } catch (error) {
      const text = error instanceof Error ? error.message : "Đã xảy ra lỗi. Bạn hãy thử lại.";
      setNotice({ text, error: true });
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  async function signOut() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await onSignOut();
    } catch {
      setNotice({ text: "Không thể đăng xuất. Hãy thử lại.", error: true });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function navigate(next: Page) {
    setDetail(null);
    setPage(next);
    setModal(null);
    if (next !== "plans") { setPlanVenue(""); setPlanTab("plans"); }
    if (next === "plans") void run();
    window.scrollTo(0, 0);
  }

  function openVenue(id: string) {
    setDetail(id);
    window.scrollTo(0, 0);
  }

  function openForm(kind: SubmissionKind, venue = "") {
    setForm({ kind, venue });
    navigate("submission");
  }

  function openPlan(venue: string) {
    setPlanVenue(venue);
    setPlanTab("create");
    navigate("plans");
  }

  function locate() {
    if (!navigator.geolocation) { setGeoState("Trình duyệt không hỗ trợ vị trí."); return; }
    setGeoState("Đang lấy vị trí…");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setPosition(`${coords.latitude.toFixed(5)},${coords.longitude.toFixed(5)}`);
      setGeoState("Đã lấy vị trí của bạn.");
    }, () => setGeoState("Không lấy được vị trí. Hãy kiểm tra quyền truy cập trong trình duyệt."), { timeout: 6000 });
  }

  const notification = notice && <div className={`toast ${notice.error ? "toast-error" : ""}`} role={notice.error ? "alert" : "status"}>
    <span>{notice.text}</span><button aria-label="Đóng thông báo" onClick={() => setNotice(null)}><X size={17} /></button>
  </div>;
  const viewer = data.viewer;

  const venue = data.venues.find((item) => item.id === detail);
  const saved = viewer.saved.map((id) => data.venues.find((item) => item.id === id)).filter((item) => item !== undefined);
  const followed = viewer.following.map((id) => data.venues.find((item) => item.id === id)).filter((item) => item !== undefined);
  const remaining = Math.max(0, freeSearchLimit - (viewer.searchDay === today ? viewer.searches : 0));
  const save = (id: string) => {
    const checked = !viewer.saved.includes(id);
    void run({ type: "bookmark", kind: "saved", venue: id, checked }, checked ? "Đã lưu quán." : "Đã bỏ lưu quán.");
  };
  const cards = { saved: viewer.saved, clock, onOpen: openVenue, onSave: save };
  const plus = () => setModal("plus");

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-content">
          <button className="brand-home" onClick={() => navigate("explore")} aria-label="La Cà Lô Cồ, về trang khám phá"><Brand compact /></button>
          <div className="header-actions">
            <Button className="quota-button" onClick={plus}>{viewer.plus ? <Crown size={19} /> : <Search size={18} />}{viewer.plus ? "Plus" : `${remaining}/${freeSearchLimit}`}</Button>
            <Button size="icon" className="account-button" aria-label="Tài khoản và thêm" onClick={() => setModal("menu")}>{viewer.name.slice(0, 1).toUpperCase()}</Button>
          </div>
        </div>
      </header>
      <main className="app-main" id="main-content">
        {page === "explore" && <div hidden={Boolean(venue)}><Explore venues={data.venues} viewer={viewer} remaining={remaining} clock={clock} run={run} onOpen={openVenue} onSave={save} onQuiz={() => navigate("quiz")}
          onContribute={() => openForm("venue")} onMembership={plus} onLocation={() => setModal("location")} /></div>}
        {page === "quiz" && <div hidden={Boolean(venue)}><QuizView viewer={viewer} venues={data.venues} clock={clock} run={run} onOpen={openVenue} onSave={save} onExplore={() => navigate("explore")} /></div>}
        {page === "saved" && <section hidden={Boolean(venue)} className="inner-view">
          <Intro title="Quán bạn muốn thử" tag="Đã lưu"><p>Lưu quán bằng biểu tượng trái tim. Danh sách lưu không giới hạn.</p></Intro>
          {saved.length ? <VenueList venues={saved} {...cards} /> : <Empty title="Chưa lưu quán nào" icon={<Heart size={30} />}>
            <p>Bấm trái tim trên thẻ quán để lưu lại.</p><Button className="brand-button" onClick={() => navigate("explore")}>Đi tìm quán</Button>
          </Empty>}
        </section>}
        {page === "plans" && <PlansView plans={data.plans} groups={data.groups} venues={data.venues} viewer={viewer} tab={planTab} setTab={setPlanTab} preselected={planVenue}
          busy={busy} run={run} onRefresh={() => { void run(); }} onMembership={plus} />}
        {page === "submission" && <SubmissionView key={`${form.kind}-${form.venue}`} kind={form.kind} selected={form.venue} venues={data.venues}
          submissions={data.submissions} run={run} busy={busy} onBack={() => { navigate("explore"); if (form.venue) openVenue(form.venue); }} />}
        {page === "profile" && <section className="inner-view" hidden={Boolean(venue)}>
          <Intro title={viewer.name} tag="Cá nhân"><p>{viewer.email || "Tài khoản khách"} · {viewer.plus ? "Plus" : "Free"}</p></Intro>
          <form className="panel compact-form profile-form" onSubmit={(event) => {
            event.preventDefault();
            void run({ type: "profile", name: String(new FormData(event.currentTarget).get("name")) }, "Đã lưu tên hiển thị.");
          }}>
            <label htmlFor="profile-name">Tên hiển thị</label>
            <div className="form-pair">
              <input id="profile-name" name="name" className="field" defaultValue={viewer.name} maxLength={80} required />
              <Button type="submit" className="brand-button" disabled={busy}>Lưu tên</Button>
            </div>
            <p className="muted small">Hồ sơ và quán đã lưu được lưu trong tài khoản của bạn.</p>
          </form>
          <div className="panel profile-summary"><div><span>Điểm đóng góp</span><strong>{viewer.points}</strong></div><div><span>Quán đã lưu</span><strong>{saved.length}</strong></div>
            <div><span>Đã được duyệt</span><strong>{data.submissions.filter((item) => item.status === "approved").length}</strong></div></div>
          <section className="results"><h2 className="display-title">Quán đang theo dõi</h2>{followed.length ? <VenueList venues={followed} {...cards} /> : <p className="muted">Chưa theo dõi quán nào. Thành viên Plus có thể theo dõi từ trang chi tiết quán.</p>}</section>
        </section>}
        {page === "venues-admin" && viewer.admin && <AdminVenues venues={data.venues} run={run} busy={busy} onBack={() => navigate("explore")} />}
        {page === "moderation" && viewer.admin && <ModerationView items={data.moderation} run={run} onBack={() => navigate("explore")} />}
        {venue && <VenueView venue={venue} viewer={viewer} community={data.community} clock={clock} onBack={() => { setDetail(null); window.scrollTo(0, 0); }}
          onSave={() => save(venue.id)} onFollow={() => {
            if (!viewer.plus) { plus(); return; }
            const checked = !viewer.following.includes(venue.id);
            void run({ type: "bookmark", kind: "following", venue: venue.id, checked }, checked ? "Đã theo dõi quán." : "Đã bỏ theo dõi.");
          }} onSubmit={(kind) => openForm(kind, venue.id)} onPlan={() => openPlan(venue.id)} />}
      </main>
      <nav className="bottom-nav" aria-label="Điều hướng chính">
        <div className="bottom-content">{nav.map(({ id, label, icon: Icon }) => (
          <button key={id} aria-current={id === page ? "page" : undefined} type="button" onClick={() => id === "menu" ? setModal("menu") : navigate(id)}>
            <Icon size={22} strokeWidth={2.1} /><span>{label}</span>
          </button>
        ))}</div>
      </nav>
      {modal === "menu" && <Modal title="Thêm" onClose={() => setModal(null)}>
        <p className="muted">{viewer.name} · {viewer.plus ? "Plus" : "Free"} · {viewer.points} điểm</p>
        <div className="menu-options">
          <button onClick={() => navigate("profile")}><UserRound size={20} /><span><strong>Cá nhân</strong><small>Điểm đóng góp và quán đang theo dõi</small></span></button>
          <button onClick={() => openForm("venue")}><Utensils size={20} /><span><strong>Thêm quán chưa có trên app</strong><small>Gửi để duyệt, nhận 20 điểm</small></span></button>
          <button onClick={() => openForm("review")}><Star size={20} /><span><strong>Check-in &amp; review</strong><small>Chia sẻ trải nghiệm tại quán</small></span></button>
          <button onClick={() => openForm("status")}><ListChecks size={20} /><span><strong>Xác nhận thông tin</strong><small>Giờ mở và tình trạng quán</small></span></button>
          <button onClick={() => { navigate("plans"); setPlanTab("groups"); }}><CalendarDays size={20} /><span><strong>Nhóm &amp; bạn bè</strong><small>Lưu tên nhóm cho các lịch hẹn</small></span></button>
          <button onClick={plus}><Crown size={20} /><span><strong>Gói thành viên</strong><small>So sánh Free và Plus</small></span></button>
          {viewer.admin && <>
            <button onClick={() => navigate("venues-admin")}><MapPin size={20} /><span><strong>Quản lý quán ăn</strong><small>Thêm hoặc sửa quán ở TP.HCM</small></span></button>
            <button onClick={() => navigate("moderation")}><ShieldCheck size={20} /><span><strong>Duyệt đóng góp</strong><small>{data.moderation.length} nội dung chờ duyệt</small></span></button>
          </>}
          <button onClick={() => setModal("help")}><HelpCircle size={20} /><span><strong>Cách dùng app</strong><small>Hướng dẫn nhanh</small></span></button>
        </div>
        <Button className="soft-button" disabled={busy} onClick={signOut}><LogOut size={16} /> Đăng xuất</Button>
      </Modal>}
      {modal === "plus" && <Modal title="Free và Plus" onClose={() => setModal(null)}>
        <div className="membership-grid">
          <div className="panel"><h3>Free</h3><p>{freeSearchLimit} lượt tìm mỗi ngày</p><p>Lưu quán và làm quiz</p></div>
          <div className="panel"><h3><Crown size={18} /> Plus</h3><p>Tìm không giới hạn</p><p>Lắc ra quán và theo dõi cập nhật</p><p>Tạo nhóm, lập kèo và chốt quán</p></div>
        </div>
        <p className="muted">{viewer.plus && viewer.plusUntil ? `Gói Plus của bạn có hiệu lực đến ${displayDay(viewer.plusUntil)}. ` : ""}Bạn hiện có {viewer.points} điểm.</p>
        <div className="action-row">
          <Button className="brand-button" disabled={busy || viewer.points < plusCost} onClick={() => run({ type: "redeem" }, "Đã đổi điểm lấy Plus.")}>Đổi {plusCost} điểm lấy {plusDays} ngày</Button>
          {!viewer.plusUntil && <Button className="soft-button" disabled={busy} onClick={() => run({ type: "tryPlus" }, "Đã bật Plus dùng thử.")}>Dùng thử Plus</Button>}
        </div>
      </Modal>}
      {modal === "help" && <Modal title="Cách dùng app" onClose={() => setModal(null)}>
        <ol className="help-list"><li>Làm quiz để lưu gu ăn uống và nhận gợi ý quán.</li><li>Tìm hoặc lọc quán, đọc nguồn thông tin rồi lưu quán muốn thử.</li><li>Gửi đóng góp để quản trị viên duyệt và tích điểm đổi Plus.</li><li>Lập kèo với Plus rồi gửi đường link cho bạn bè.</li></ol>
      </Modal>}
      {modal === "location" && <Modal title="Vị trí của bạn" onClose={() => setModal(null)}>
        <p className="muted">Khoảng cách trong danh sách được đo từ điểm tham chiếu Thạnh Mỹ Tây. Bạn có thể xem vị trí hiện tại riêng trên Google Maps.</p>
        {geoState && <p role="status">{geoState}</p>}
        <div className="action-row"><Button className="brand-button" onClick={locate}><MapPin size={18} /> Lấy vị trí</Button>
          {position && <Button className="soft-button" render={<a target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(position)}`} />} nativeButton={false}>Xem trên Google Maps</Button>}</div>
      </Modal>}
      {notification}
    </div>
  );
}

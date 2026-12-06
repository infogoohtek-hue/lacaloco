"use client";

import { CalendarDays, Check, ChevronRight, Heart, MapPin, Plus, Sparkles } from "lucide-react";
import { useFormStatus } from "react-dom";
import { startGoogle } from "@/app/auth-actions";
import { Button } from "@/components/ui/button";
import type { SessionInfo } from "@/lib/app-model";
import { Brand } from "./common";

const features = [
  { icon: Plus, title: "Đóng góp quán", text: "app chưa có, được duyệt thì cộng điểm" },
  { icon: Sparkles, title: "Quiz tìm gu", text: "để app gợi ý đúng quán" },
  { icon: Check, title: "Thông tin có nguồn và ngày cập nhật", text: "cho giờ mở, giá và menu" },
  { icon: Heart, title: "Lưu quán", text: "bạn muốn thử" },
  { icon: CalendarDays, title: "Lên lịch đi ăn", text: "và xem giờ mở của quán" },
];

function GoogleButton({ enabled }: { enabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="google-button" disabled={!enabled || pending}>
      <span className="google-g" aria-hidden="true">G</span>
      {pending ? "Đang mở Google…" : "Đăng nhập bằng Google"}
    </Button>
  );
}

export function Landing({ data, error, busy, onGuest, retry }: {
  data: SessionInfo | null; error: string; busy: boolean; onGuest: () => void; retry: () => void;
}) {
  return (
    <main className="landing rays">
      <div className="landing-wrap">
        <div className="landing-brand">
          <p className="location-chip"><MapPin size={16} /> Thạnh Mỹ Tây, Bình Thạnh</p>
          <h1><Brand /></h1>
          <p className="landing-lede">Tìm quán ăn, quán nước hợp gu. Biết quán có đáng ghé, <strong>trước khi đi.</strong></p>
        </div>
        <div className="landing-content">
          <ul className="feature-list">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title}><Icon size={21} strokeWidth={2.3} /><span><strong>{title}</strong> {text}</span></li>
            ))}
          </ul>
          <section className="signin-card" aria-label="Đăng nhập">
            <form action={startGoogle}>
              <GoogleButton enabled={Boolean(data?.googleEnabled)} />
            </form>
            {data?.guestEnabled && <Button className="brand-button guest-button" disabled={busy} onClick={onGuest}>
              {busy ? "Đang mở…" : "Khám phá bản dùng thử"} <ChevronRight size={17} />
            </Button>}
            {!data && !error && <p className="signin-note" role="status">Đang kết nối…</p>}
            {data && !data.googleEnabled && <p className="signin-note">Đăng nhập Google sẽ khả dụng khi ứng dụng được cấu hình OAuth.</p>}
            {error && <p className="signin-error" role="alert">{error}</p>}
            {error && <Button variant="outline" className="soft-button" onClick={retry}>Thử lại</Button>}
          </section>
        </div>
      </div>
    </main>
  );
}

"use client";

import Image from "next/image";
import { Bell, CalendarPlus, Camera, CircleAlert, Heart, MapPin, Navigation, Phone, Plus, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Submission, SubmissionKind, Viewer } from "@/lib/app-model";
import { catalogDate, mapsUrl, venueHours, type Venue } from "@/lib/catalog";
import { Back, displayDay, distanceLabel, Symbol } from "./common";

export function VenueView({ venue, viewer, community, clock, onBack, onSave, onFollow, onSubmit, onPlan }: {
  venue: Venue; viewer: Viewer; community: Submission[]; clock: string;
  onBack: () => void; onSave: () => void; onFollow: () => void;
  onSubmit: (kind: SubmissionKind) => void; onPlan: () => void;
}) {
  const updates = community.filter((item) => item.venueId === venue.id);
  const photos = community.filter((item) => item.image && (item.venueId === venue.id || item.id === venue.id));
  const reviews = updates.filter((item) => item.kind === "review");
  const reports = updates.filter((item) => item.kind === "status");
  const lastPrice = updates.find((item) => item.kind === "price");
  const saved = viewer.saved.includes(venue.id);
  const followed = viewer.following.includes(venue.id);
  const available = !venue.hours.startsWith("Không còn");
  const sourceDate = venue.updatedAt ? displayDay(venue.updatedAt) : catalogDate;
  return (
    <article className="inner-view detail-view">
      <header className="detail-hero rays">
        <div className="detail-tools"><Back onClick={onBack} />
          <Button className="icon-button detail-bell" size="icon" aria-label={followed ? "Bỏ theo dõi quán" : "Theo dõi quán"} aria-pressed={followed} onClick={onFollow}>
            <Bell size={21} fill={followed ? "currentColor" : "none"} />
          </Button></div>
        <div className="detail-symbol">{venue.image ? <Image src={venue.image} alt="" width={360} height={200} /> : <Symbol venue={venue} size={86} />}</div>
        <div><p className="kicker">{venue.kind}</p><h1>{venue.name}</h1>
          <p className="detail-address"><MapPin size={17} /> {venue.address || "Chưa có địa chỉ"} {venue.distance !== null && `· ${distanceLabel(venue.distance)}`}</p></div>
      </header>
      <div className="detail-actions">
        <Button className="brand-button" onClick={() => onSubmit("review")}><Camera size={18} /> Check-in &amp; review</Button>
        <Button className="soft-button" variant="outline" onClick={onSave}><Heart size={17} fill={saved ? "currentColor" : "none"} /> {saved ? "Đã lưu" : "Lưu quán"}</Button>
        <Button className="soft-button" variant="outline" onClick={onPlan} disabled={!available}><CalendarPlus size={18} /> Rủ bạn đi ăn</Button>
      </div>
      <section className="panel detail-info" aria-label="Thông tin chính">
        <div className="detail-facts">
          <div><span>Giờ hoạt động</span><strong>{venueHours(venue, clock)}</strong></div>
          <div><span>Mức giá</span><strong>{venue.price || "Chưa có giá món"}{venue.price.startsWith("₫") && " Google"}</strong></div>
          <div><span>Điểm Google Maps</span><strong>{venue.rating !== null ? <><Star size={15} /> {venue.rating.toFixed(1).replace(".", ",")}</> : "Chưa có"}</strong></div>
        </div>
        <p className="muted small">Nguồn: {venue.community ? "Danh mục cộng đồng" : venue.updatedAt ? "Quản trị viên" : "Google Maps trong bản tham chiếu"} · {sourceDate}.
        </p>
        <div className="action-row">
          {available && <Button className="soft-button" variant="outline" render={<a href={mapsUrl(venue)} target="_blank" rel="noreferrer" />} nativeButton={false}><Navigation size={16} /> Chỉ đường</Button>}
          {venue.phone && <Button className="soft-button" variant="outline" render={<a href={`tel:${venue.phone}`} />} nativeButton={false}><Phone size={16} /> Gọi {venue.phone}</Button>}
          <Button className="soft-button" variant="outline" onClick={() => onSubmit("price")}><Plus size={16} /> Cập nhật giá</Button>
          <Button className="soft-button" variant="outline" onClick={() => onSubmit("status")}><CircleAlert size={16} /> Báo tình trạng</Button>
        </div>
      </section>
      <section className="panel detail-note">
        <p className="kicker">Kết luận nhanh</p>
        <h2 className="display-title">{!available ? "Chưa nên ghé vội" : venue.rating !== null && venue.rating >= 4.5 ? "Đáng ghé" : "Nên xem thêm trước khi đi"}</h2>
        <p>{reviews.length ? `${reviews.length} nhận xét đã được duyệt.` : "Chưa có nhận xét cá nhân được duyệt."} {!venue.opens && "Giờ hoạt động chỉ mang tính tham khảo."}</p>
      </section>
      <div className="detail-sections">
        <details className="panel" open><summary>Thông tin còn đúng không?</summary><p className="muted">Bạn có thể gửi giờ mở hoặc tình trạng mới. Cập nhật sẽ hiển thị sau khi được duyệt.</p>
          <Button className="soft-button" onClick={() => onSubmit("status")}>Gửi cập nhật</Button></details>
        <details className="panel"><summary>Tình hình quán bạn cập nhật</summary>{reports.length
          ? reports.map((item) => <p key={item.id}>{item.detail} <span className="muted">· {displayDay(item.date)}</span></p>)
          : <p className="muted">Chưa có báo cáo tình trạng được duyệt.</p>}</details>
        <details className="panel"><summary>Tổng hợp từ các nguồn</summary><p>{venue.community ? "Danh mục cộng đồng" : venue.updatedAt ? "Quản trị viên" : "Google Maps"} · {sourceDate}</p>
          {venue.sourceUrl && <a className="text-link" href={venue.sourceUrl} target="_blank" rel="noreferrer">Xem nguồn do người gửi cung cấp</a>}
          {venue.mapId && <a className="text-link" href={mapsUrl(venue)} target="_blank" rel="noreferrer">Xem hồ sơ trên Google Maps</a>}</details>
        <details className="panel"><summary>Menu &amp; giá</summary>
          <p>{lastPrice?.detail || (venue.price ? `Mức giá tham khảo: ${venue.price}` : "Chưa có giá món.")}</p>
          {photos.length > 0 && <div className="photo-grid">{photos.map(({ id, title, image }) => image && (
            <Image key={id} src={image} alt={`Ảnh đóng góp · ${title}`} width={340} height={220} unoptimized />
          ))}</div>}
          <Button className="soft-button" onClick={() => onSubmit("price")}>Gửi ảnh menu hoặc giá mới</Button>
        </details>
        <details className="panel"><summary>Review của bạn</summary>{reviews.length ? reviews.map((review) => <div key={review.id} className="review-row">
          <strong>{review.rating}/5 · {displayDay(review.date)}</strong><p>{review.detail}</p></div>) : <p className="muted">Chưa có review được duyệt.</p>}</details>
      </div>
    </article>
  );
}

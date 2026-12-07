"use client";

import Image from "next/image";
import { Dialog } from "@base-ui/react/dialog";
import { ChevronLeft, Coffee, CookingPot, Heart, IceCreamCone, MapPin, Sandwich, Soup, Star, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { normalize, venueHours, type Venue } from "@/lib/catalog";
import type { AppAction } from "@/lib/app-schema";
import type { VenueAvatarId } from "@/lib/venue-avatars";

export type RunAction = (action: AppAction, message?: string) => Promise<boolean>;

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className={compact ? "brand brand-compact" : "brand"} aria-label="La Cà Lô Cồ">
      <span aria-hidden="true">LA CÀ</span><span aria-hidden="true">LÔ CỒ</span>
    </span>
  );
}

export function Intro({ tag, title, children }: { tag: string; title: string; children?: ReactNode }) {
  return (
    <header className="page-intro">
      <p className="eyebrow">{tag}</p>
      <h1>{title}</h1>
      {children && <div className="intro-description">{children}</div>}
    </header>
  );
}

export function Empty({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return <div className="panel empty">{icon}<h2>{title}</h2>{children}</div>;
}

const venueIcons = { pot: CookingPot, soup: Soup, sandwich: Sandwich, coffee: Coffee, dessert: IceCreamCone };

type VenueAppearance = Pick<Venue, "kind" | "avatar" | "image">;

export function Symbol({ venue, size = 34 }: { venue: VenueAppearance; size?: number }) {
  const kind = normalize(venue.kind);
  const avatar: VenueAvatarId = venue.avatar ?? (
    /ca phe|nuoc ep|tra sua/.test(kind) ? "coffee"
      : /kem|che|flan|banh ngot|tiem banh|bingsu/.test(kind) ? "dessert"
      : /banh mi|pizza|burger|steak/.test(kind) ? "sandwich"
      : /bun|pho|ramen|hu tieu|hoanh thanh/.test(kind) ? "soup"
      : "pot"
  );
  const Icon = venueIcons[avatar] ?? CookingPot;
  return <Icon aria-hidden="true" size={size} strokeWidth={1.7} />;
}

export function VenueArtwork({ venue, size = 34 }: { venue: VenueAppearance; size?: number }) {
  return (
    <span className="venue-art" data-color={venue.kind.charCodeAt(0) % 3 || 0}>
      {venue.image ? <Image src={venue.image} alt="" fill sizes="64px" /> : <Symbol venue={venue} size={size} />}
    </span>
  );
}

export function distanceLabel(distance: number | null) {
  if (distance === null) return "Chưa có khoảng cách";
  return distance >= 1000 ? `${(distance / 1000).toLocaleString("vi-VN")} km` : `${distance} m`;
}

export function displayDay(date: string) {
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(date));
}

export function VenueCard({ venue, saved, clock, onOpen, onSave }: {
  venue: Venue; saved: boolean; clock: string; onOpen: () => void; onSave: () => void;
}) {
  const hours = venueHours(venue, clock);
  return (
    <article className="venue-card" aria-label={venue.name}>
      <button className="venue-target" onClick={onOpen} aria-label={`Xem ${venue.name}`} />
      <VenueArtwork venue={venue} />
      <div className="venue-copy">
        <h3>{venue.name}</h3>
        <p>{venue.kind}{venue.area && " · " + venue.area}</p>
        <div className="venue-meta">
          <span className="pill">{venue.price || "Chưa có giá"}{venue.price.startsWith("₫") && " Google"}</span>
          {venue.rating !== null && <span className="rating"><Star size={13} /> {venue.rating.toFixed(1).replace(".", ",")}</span>}
          <span className="distance"><MapPin size={13} /> {distanceLabel(venue.distance)}</span>
        </div>
        <p className={/Đang mở|24 giờ/.test(hours) ? "hours is-open" : "hours"}>{hours}</p>
      </div>
      <Button className="icon-button save-button" size="icon" variant="ghost" aria-label={saved ? "Bỏ lưu quán" : "Lưu quán"} aria-pressed={saved} onClick={onSave}>
        <Heart size={19} fill={saved ? "currentColor" : "none"} />
      </Button>
    </article>
  );
}

export function VenueList({ venues, saved, clock, onOpen, onSave }: {
  venues: Venue[]; saved: string[]; clock: string; onOpen: (id: string) => void; onSave: (id: string) => void;
}) {
  return <div className="venue-grid">{venues.map((venue) => (
    <VenueCard key={venue.id} venue={venue} saved={saved.includes(venue.id)} clock={clock} onOpen={() => onOpen(venue.id)} onSave={() => onSave(venue.id)} />
  ))}</div>;
}

export function Back({ onClick }: { onClick: () => void }) {
  return <Button variant="ghost" className="back-button" onClick={onClick}><ChevronLeft size={18} /> Quay lại</Button>;
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="dialog-backdrop" />
        <Dialog.Popup className="dialog-card">
          <div className="dialog-header">
            <Dialog.Title className="display-title">{title}</Dialog.Title>
            <Dialog.Close render={<Button variant="ghost" size="icon" className="icon-button" aria-label="Đóng" />}><X size={20} /></Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

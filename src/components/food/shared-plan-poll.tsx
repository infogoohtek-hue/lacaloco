"use client";

import { Check, MapPin, RotateCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useTransition } from "react";
import { submitSharedVote } from "@/app/keo/[id]/vote-actions";
import { Button } from "@/components/ui/button";
import { mapsUrl, type Venue } from "@/lib/catalog";
import { VenueArtwork } from "./common";

export function SharedPlanPoll({ planId, options, voted, closed, winner, voteCounts }: {
  planId: string; options: Venue[]; voted: string | null; closed: boolean; winner: string | null;
  voteCounts: Record<string, number>;
}) {
  const router = useRouter();
  const [feedback, vote, pending] = useActionState(submitSharedVote, null);
  const [refreshing, refresh] = useTransition();
  const total = Object.values(voteCounts).reduce((sum, count) => sum + count, 0);

  return (
    <section className="stack shared-poll" aria-label="Bình chọn quán">
      <div className="section-bar">
        <div>
          <h2 className="display-title">Bình chọn quán</h2>
          <p className="muted" aria-live="polite">{total} phiếu bình chọn</p>
        </div>
        {!closed && <Button type="button" className="soft-button" disabled={pending || refreshing} onClick={() => refresh(() => router.refresh())}>
          <RotateCw aria-hidden="true" /> {refreshing ? "Đang làm mới…" : "Làm mới kết quả"}
        </Button>}
      </div>
      {!closed && options.length > 0 && <p className="muted">Chọn một quán bạn muốn đi. Bạn có thể đổi lựa chọn trước khi kèo chốt.</p>}
      {feedback && <p className={feedback.error ? "signin-error" : "kicker"} role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
      {options.length ? (
        <form action={vote} className="stack" aria-busy={pending}>
          <input type="hidden" name="plan" value={planId} />
          {options.map((venue) => {
            const selected = voted === venue.id;
            return (
              <article key={venue.id} className="panel shared-poll-option" data-selected={selected}>
                <div className="shared-poll-venue">
                  <VenueArtwork venue={venue} />
                  <div>
                    <h3>{venue.name}</h3>
                    <p className="muted">{venue.address}{venue.area && !venue.address.includes(venue.area) && ", " + venue.area}</p>
                    {venue.price && <p className="muted">{venue.price}</p>}
                  </div>
                </div>
                <div className="shared-poll-controls">
                  <span className="pill">{voteCounts[venue.id] ?? 0} phiếu</span>
                  {winner === venue.id && <span className="pill pill-mint"><Check aria-hidden="true" /> Quán đã chốt</span>}
                  <a className="text-link" href={mapsUrl(venue)} target="_blank" rel="noreferrer"><MapPin size={15} aria-hidden="true" /> Chỉ đường</a>
                  {!closed && <Button type="submit" name="venue" value={venue.id} disabled={pending || refreshing}
                    aria-pressed={selected} aria-label={`${selected ? "Đã chọn" : "Bình chọn"} ${venue.name}`}
                    className={selected ? "soft-button" : "brand-button"}>
                    {selected ? <><Check aria-hidden="true" /> Đã chọn</> : "Bình chọn"}
                  </Button>}
                </div>
              </article>
            );
          })}
        </form>
      ) : <p className="panel muted">Kèo này chưa có quán khả dụng.</p>}
    </section>
  );
}

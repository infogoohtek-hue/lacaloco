import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Check, MapPin } from "lucide-react";
import { connection } from "next/server";
import { mapsUrl } from "@/lib/catalog";
import { getSharedPlan } from "@/lib/mongo-app";

export const metadata: Metadata = {
  title: "Lịch hẹn ăn uống | La Cà Lô Cồ",
  robots: { index: false, follow: false },
};

export default async function SharedPlanPage({ params }: PageProps<"/keo/[id]">) {
  await connection();
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) notFound();
  const shared = await getSharedPlan(id);
  if (!shared) notFound();

  const { plan, options } = shared;
  const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" })
    .format(new Date(plan.time + ":00+07:00"));

  return (
    <div className="app-shell">
      <main className="app-main">
        <section className="inner-view shared-plan">
          <header className="page-intro">
            <p className="eyebrow">Kèo ăn uống</p>
            <h1>{plan.title}</h1>
            <p className="kicker"><CalendarDays size={18} /> {date}</p>
            <p className="muted">{plan.closed ? "Đã chốt quán" : "Đang chọn quán"}</p>
          </header>
          <div className="stack">
            {options.map((venue) => (
              <article key={venue.id} className="panel">
                <h2 className="display-title">{venue.name}</h2>
                {plan.winner === venue.id && <p className="kicker"><Check size={17} /> Quán đã chốt</p>}
                <p>{venue.address}{venue.area && !venue.address.includes(venue.area) && ", " + venue.area}</p>
                {venue.price && <p className="muted">{venue.price}</p>}
                <a className="text-link" href={mapsUrl(venue)} target="_blank" rel="noreferrer"><MapPin size={16} /> Chỉ đường</a>
              </article>
            ))}
          </div>
          <Link href="/" className="text-link shared-home">Khám phá La Cà Lô Cồ</Link>
        </section>
      </main>
    </div>
  );
}

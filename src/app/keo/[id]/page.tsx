import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { connection } from "next/server";
import { SharedPlanPoll } from "@/components/food/shared-plan-poll";
import { sharedPlanId } from "@/lib/app-schema";
import { getSharedPlan } from "@/lib/mongo-app";
import { planVoter } from "@/lib/plan-voter";

export const metadata: Metadata = {
  title: "Lịch hẹn ăn uống | La Cà Lô Cồ",
  robots: { index: false, follow: false },
};

export default async function SharedPlanPage({ params }: PageProps<"/keo/[id]">) {
  await connection();
  const { id } = await params;
  if (!sharedPlanId.safeParse(id).success) notFound();
  const shared = await getSharedPlan(id, await planVoter());
  if (!shared) notFound();

  const { plan, options, voteCounts, voted } = shared;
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
            <span className={plan.closed ? "pill" : "pill pill-mint"}>{plan.closed ? "Kèo đã chốt" : "Đang mở bình chọn"}</span>
          </header>
          <SharedPlanPoll planId={id} options={options} voted={voted} voteCounts={voteCounts} closed={plan.closed} winner={plan.winner} />
          <Link href="/" className="text-link shared-home">Khám phá La Cà Lô Cồ</Link>
        </section>
      </main>
    </div>
  );
}

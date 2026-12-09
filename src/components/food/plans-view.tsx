"use client";

import { CalendarDays, Check, ChevronRight, Crown, Link2, RotateCw, Search, UsersRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { Group, PlanWithVotes, Viewer } from "@/lib/app-model";
import { normalize, venueHours, type Venue } from "@/lib/catalog";
import { distanceLabel, Empty, Intro, type RunAction } from "./common";

export type PlanTab = "plans" | "create" | "groups";

function venueHint(venue: Venue, time: string) {
  const hint = venueHours(venue, time);
  if (hint === "24 giờ") return "Theo nguồn, quán mở 24 giờ.";
  if (hint.startsWith("Đã đóng") || hint.startsWith("Qua giờ")) return "Giờ hẹn có thể nằm ngoài giờ mở của quán.";
  if (hint.startsWith("Đang mở")) return "Giờ hẹn nằm trong khung giờ quán đã công bố.";
  return "Chưa đủ dữ liệu để xác nhận giờ mở. Nên gọi quán trước.";
}

function SharePlan({ id }: { id: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const path = "/keo/" + id;
  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setState("copied");
    } catch {
      setState("manual");
    }
  }
  return (
    <div className="plan-sharing">
      <div className="action-row">
        <Button className="soft-button" variant="outline" onClick={copy}><Link2 size={17} /> Sao chép link kèo</Button>
        <a className="text-link" href={path} target="_blank" rel="noreferrer">Mở link</a>
      </div>
      {state === "copied" && <p className="muted small" role="status">Đã sao chép link kèo.</p>}
      {state === "manual" && <input className="field" value={new URL(path, window.location.origin).href}
        aria-label="Link kèo để sao chép" readOnly onFocus={(event) => event.target.select()} />}
    </div>
  );
}

function PlanList({ plans, groups, byId, run, busy, onCreate, onRefresh }: {
  plans: PlanWithVotes[]; groups: Group[]; byId: Map<string, Venue>; run: RunAction; busy: boolean;
  onCreate: () => void; onRefresh: () => void;
}) {
  if (!plans.length) return <Empty title="Chưa có kèo nào" icon={<CalendarDays size={28} />}>
    <p>Lập kèo để lưu lịch hẹn và chọn quán.</p><Button className="brand-button" onClick={onCreate}>Lập kèo <ChevronRight size={16} /></Button>
  </Empty>;
  return <div className="stack">
    <div className="plan-refresh"><Button type="button" className="soft-button" onClick={onRefresh} disabled={busy}>
      <RotateCw aria-hidden="true" /> Làm mới phiếu bình chọn
    </Button></div>
    {plans.map((plan) => {
    const [day, time] = plan.time.split("T");
    const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(`${day}T12:00:00+07:00`));
    const winner = plan.winner ? byId.get(plan.winner) : null;
    const group = groups.find((item) => item.id === plan.group);
    return (
      <article key={plan.id} className="panel plan-card">
        <div className="section-bar"><p className="kicker"><CalendarDays size={17} /> {date} · {time}</p><span className={plan.closed ? "pill" : "pill pill-mint"}>{plan.closed ? "Đã chốt" : "Đang chọn quán"}</span></div>
        <h2 className="display-title">{plan.title}</h2>{group && <p className="muted">{group.name}</p>}
        {winner && <p className="plan-winner"><Check size={18} /> Đã chốt: <strong>{winner.name}</strong></p>}
        <div className="vote-options">
          {plan.options.map((id) => {
            const venue = byId.get(id);
            if (!venue) return null;
            return <button key={id} className="vote-option" type="button" aria-pressed={plan.voted === id} disabled={plan.closed || busy}
              onClick={() => run({ type: "vote", plan: plan.id, venue: id }, "Đã lưu lựa chọn của bạn.")}>
              <span><strong>{venue.name}</strong><small>{venue.price || "Chưa rõ giá"} · {distanceLabel(venue.distance)}</small><small>{venueHint(venue, time)}</small></span>
              <span className="plan-option-count"><span className="pill">{plan.voteCounts?.[id] ?? 0} phiếu</span>
                {plan.voted === id && <Check size={18} aria-hidden="true" />}
              </span>
            </button>;
          })}
        </div>
        <SharePlan id={plan.id} />
        {!plan.closed && <div className="action-row">
          <Button className="brand-button" disabled={busy || !plan.voted || !byId.has(plan.voted)} onClick={() => run({ type: "closePlan", plan: plan.id }, "Đã chốt quán cho lịch hẹn.")}>Chốt quán</Button>
        </div>}
      </article>
    );
  })}</div>;
}

function CreatePlan({ venues, groups, preselected, run, onCreated, busy }: {
  venues: Venue[]; groups: Group[]; preselected: string; run: RunAction; onCreated: () => void; busy: boolean;
}) {
  const [chosen, setChosen] = useState<string[]>(preselected ? [preselected] : []);
  const [filter, setFilter] = useState("");
  const shown = venues.filter((venue) => !venue.hours.startsWith("Không còn") && normalize(`${venue.name} ${venue.kind} ${venue.address} ${venue.area ?? ""}`).includes(normalize(filter)));
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (await run({
      type: "plan", title: String(values.get("title")), time: String(values.get("time")),
      group: String(values.get("group") || "") || null, venues: chosen,
    }, "Đã lưu lịch hẹn.")) onCreated();
  }
  return <form className="panel form-card" onSubmit={create}><fieldset disabled={busy}>
    <label>Tên kèo <input className="field" name="title" placeholder="Ví dụ: Mì cay cuối tuần" maxLength={100} required /></label>
    <div className="form-pair"><label>Ngày và giờ hẹn (giờ Việt Nam) <input className="field" name="time" type="datetime-local" required /></label>
      <label>Nhóm (tùy chọn) <select className="field" name="group"><option value="">Chọn sau</option>{groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}</select></label></div>
    <label>Tìm quán đề xuất <span className="search-input"><Search size={19} /><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Tên quán, món hoặc khu vực" type="search" /></span></label>
    {chosen.length > 0 && <div className="choice-chips">{chosen.map((id) => <button className="filter-chip" type="button" aria-pressed key={id} onClick={() => setChosen(chosen.filter((item) => item !== id))}>{venues.find((venue) => venue.id === id)?.name} ×</button>)}</div>}
    <div className="plan-picker" role="group" aria-label="Chọn từ 2 đến 5 quán">
      {shown.length ? shown.slice(0, filter ? 30 : 20).map((venue) => <label key={venue.id}>
        <input type="checkbox" checked={chosen.includes(venue.id)} disabled={!chosen.includes(venue.id) && chosen.length >= 5} onChange={(event) => setChosen(event.target.checked ? [...chosen, venue.id] : chosen.filter((item) => item !== venue.id))} />
        {venue.name} <span className="muted small">{venue.kind}</span>
      </label>) : <p className="muted">Không tìm thấy quán.</p>}
    </div>
    <Button type="submit" className="brand-button" disabled={chosen.length < 2}><CalendarDays size={17} /> Lưu lịch hẹn</Button>
  </fieldset></form>;
}

function GroupList({ groups, viewer, run, onMembership, busy }: {
  groups: Group[]; viewer: Viewer; run: RunAction; onMembership: () => void; busy: boolean;
}) {
  return <div className="stack">
    {groups.map((group) => <article className="panel" key={group.id}><h2 className="display-title">{group.name}</h2></article>)}
    {viewer.plus ? <form className="panel compact-form" onSubmit={async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      if (await run({ type: "group", name: String(new FormData(form).get("name")) }, "Đã tạo nhóm.")) form.reset();
    }}>
      <label htmlFor="group-name">Tạo nhóm mới</label><div className="form-pair"><input className="field" name="name" id="group-name" maxLength={80} placeholder="Tên nhóm của bạn" required /><Button type="submit" disabled={busy} className="brand-button"><UsersRound size={16} /> Tạo nhóm</Button></div>
    </form> : <Button className="soft-button" variant="outline" onClick={onMembership}><Crown size={17} /> Tạo nhóm với Plus</Button>}
  </div>;
}

export function PlansView({ plans, groups, venues, viewer, tab, setTab, preselected, busy, run, onRefresh, onMembership }: {
  plans: PlanWithVotes[]; groups: Group[]; venues: Venue[]; viewer: Viewer; tab: PlanTab; setTab: (tab: PlanTab) => void;
  preselected: string; busy: boolean; run: RunAction; onRefresh: () => void; onMembership: () => void;
}) {
  return (
    <section className="inner-view">
      <Intro tag="Hẹn ăn" title="Lên lịch đi ăn và chọn quán"><p>Sao chép link kèo để bạn bè bình chọn. Xem số phiếu rồi chọn quán để chốt lịch hẹn.</p>
        <button type="button" className="text-link" onClick={onMembership}>So sánh Free và Plus</button>
      </Intro>
      <div className="segmented" role="group" aria-label="Hẹn ăn">
        {([["plans", "Kèo"], ["create", "Lập kèo"], ["groups", "Nhóm"]] as const).map(([id, name]) => (
          <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>
        ))}
      </div>
      {tab === "plans" && <PlanList plans={plans} groups={groups} byId={new Map(venues.map((venue) => [venue.id, venue]))} run={run} busy={busy} onRefresh={onRefresh} onCreate={() => setTab("create")} />}
      {tab === "create" && (viewer.plus ? <CreatePlan venues={venues} groups={groups} preselected={preselected} run={run} busy={busy} onCreated={() => setTab("plans")} />
        : <Empty title="Lập kèo với Plus" icon={<Crown size={28} />}><Button className="brand-button" onClick={onMembership}>Xem gói Plus</Button></Empty>)}
      {tab === "groups" && <GroupList groups={groups} viewer={viewer} run={run} onMembership={onMembership} busy={busy} />}
    </section>
  );
}

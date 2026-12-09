import {
  formatVietnamDay, freeSearchLimit, plusCost, plusDays,
  type AccountIdentity, type AppData, type Group, type Plan, type Submission,
} from "./app-model";
import { type AppAction } from "./app-schema";
import { defaultArea, seedVenues, type Venue } from "./catalog";

type StoredPlan = Plan & { guestVotes?: Record<string, string> };

export type AccountData = {
  identity: AccountIdentity;
  displayName?: string;
  points: number;
  plusUntil: string | null;
  searchDay: string;
  searches: number;
  saved: string[];
  following: string[];
  answers: string[][] | null;
  submissions: Submission[];
  groups: Group[];
  plans: StoredPlan[];
  legacyImported?: boolean;
};

const hasPlus = (account: AccountData, now: Date) => Boolean(account.plusUntil && account.plusUntil > now.toISOString());

export function countPlanVotes({ options, voted, guestVotes }: StoredPlan, available: ReadonlySet<string>) {
  const counts = new Map(options.filter((id) => available.has(id)).map((id) => [id, 0]));
  for (const id of [voted, ...Object.values(guestVotes ?? {})]) {
    const count = id === null ? undefined : counts.get(id);
    if (id !== null && count !== undefined) counts.set(id, count + 1);
  }
  return Object.fromEntries(counts);
}

export function newAccount(identity: AccountIdentity): AccountData {
  return {
    identity, points: 0, plusUntil: null, searchDay: "", searches: 0,
    saved: [], following: [], answers: null, submissions: [], groups: [], plans: [],
  };
}

export function approvedVenues(approved: Submission[], managed: Venue[]) {
  const venues = new Map<string, Venue>(seedVenues.map((venue) => [venue.id, { ...venue, area: defaultArea }]));
  for (const entry of approved) {
    if (entry.kind !== "venue") continue;
    venues.set(entry.id, {
      id: entry.id, name: entry.title, kind: entry.category, address: entry.address, area: entry.area || undefined, price: entry.price,
      rating: null, distance: null, hours: entry.closes ? `Đến ${entry.closes}` : "",
      opens: entry.opens || undefined, closes: entry.closes || undefined,
      sourceUrl: entry.source || undefined, updatedAt: entry.reviewedAt ?? entry.date, community: true,
    });
  }
  for (const venue of managed) venues.set(venue.id, venue);
  for (const entry of approved.toReversed()) {
    const venue = entry.venueId && venues.get(entry.venueId);
    if (!venue) continue;
    const updatedAt = entry.reviewedAt ?? entry.date;
    if (venue.updatedAt && venue.updatedAt >= updatedAt) continue;
    if (entry.kind === "price") venues.set(venue.id, { ...venue, price: entry.price, updatedAt });
    if (entry.kind === "status" && entry.opens && entry.closes) {
      venues.set(venue.id, { ...venue, hours: `Đến ${entry.closes}`, opens: entry.opens, closes: entry.closes, updatedAt });
    }
  }
  return [...venues.values()];
}

export function toAppData(account: AccountData, now: Date, venues: Venue[], community: Submission[],
  moderation: Submission[], admin: boolean, venueImages: string[]): AppData {
  const searchDay = formatVietnamDay(now);
  const available = new Set(venues.map(({ id }) => id));
  return {
    viewer: {
      name: account.displayName ?? account.identity.name,
      email: account.identity.email,
      guest: account.identity.guest,
      admin,
      plus: hasPlus(account, now),
      plusUntil: account.plusUntil,
      points: account.points,
      searchDay,
      searches: account.searchDay === searchDay ? account.searches : 0,
      saved: account.saved,
      following: account.following,
      answers: account.answers,
    },
    venues,
    submissions: account.submissions,
    moderation,
    community,
    groups: account.groups,
    venueImages,
    legacyImported: Boolean(account.legacyImported),
    plans: account.plans
      .toSorted((left, right) => Number(left.closed) - Number(right.closed) || right.time.localeCompare(left.time))
      .map(({ guestVotes, ...plan }) => ({ ...plan, voteCounts: countPlanVotes({ ...plan, guestVotes }, available) })),
  };
}

export class AppInputError extends Error {}

function assertVenue(venues: Venue[], id: string) {
  if (!venues.some((venue) => venue.id === id)) throw new AppInputError("Không tìm thấy quán này.");
}

export function updateAccount(account: AccountData, action: Exclude<AppAction, { type: "saveVenue" | "deleteVenue" }>, now: Date, venues: Venue[]) {
  switch (action.type) {
    case "profile":
      account.displayName = action.name;
      return;
    case "bookmark": {
      assertVenue(venues, action.venue);
      if (action.kind === "following" && action.checked && !hasPlus(account, now)) {
        throw new AppInputError("Theo dõi cập nhật dành cho thành viên Plus.");
      }
      const others = account[action.kind].filter((id) => id !== action.venue);
      account[action.kind] = action.checked ? [action.venue, ...others] : others;
      return;
    }
    case "quiz":
      account.answers = action.answers;
      return;
    case "search": {
      if (hasPlus(account, now)) return;
      const today = formatVietnamDay(now);
      const count = account.searchDay === today ? account.searches : 0;
      if (count >= freeSearchLimit) throw new AppInputError("Bạn đã hết lượt tìm hôm nay.");
      account.searchDay = today;
      account.searches = count + 1;
      return;
    }
    case "redeem":
    case "tryPlus": {
      const trial = action.type === "tryPlus";
      if (trial && account.plusUntil) throw new AppInputError("Mỗi tài khoản có một lượt thử Plus.");
      if (!trial && account.points < plusCost) throw new AppInputError(`Bạn cần ${plusCost} điểm để đổi Plus.`);
      const time = Math.max(now.getTime(), account.plusUntil ? Date.parse(account.plusUntil) : 0);
      account.plusUntil = new Date(time + plusDays * 86_400_000).toISOString();
      if (!trial) account.points -= plusCost;
      return;
    }
    case "group":
      if (!hasPlus(account, now)) throw new AppInputError("Tạo nhóm dành cho thành viên Plus.");
      account.groups.unshift({ id: crypto.randomUUID(), name: action.name });
      return;
    case "plan": {
      if (!hasPlus(account, now)) throw new AppInputError("Lập kèo dành cho thành viên Plus.");
      const time = Date.parse(`${action.time}:00+07:00`);
      if (!Number.isFinite(time) || time <= now.getTime()) throw new AppInputError("Hãy chọn thời gian trong tương lai.");
      if (new Date(time + 7 * 3_600_000).toISOString().slice(0, 16) !== action.time) throw new AppInputError("Giờ hẹn không hợp lệ.");
      if (action.group && !account.groups.some((group) => group.id === action.group)) throw new AppInputError("Không tìm thấy nhóm đã chọn.");
      action.venues.forEach((venue) => assertVenue(venues, venue));
      account.plans.unshift({
        id: crypto.randomUUID(), title: action.title, time: action.time, group: action.group,
        closed: false, winner: null, voted: null, options: action.venues,
      });
      return;
    }
    case "vote":
    case "closePlan": {
      const plan = account.plans.find((item) => item.id === action.plan);
      if (!plan || plan.closed) throw new AppInputError("Kèo này đã chốt hoặc không tồn tại.");
      if (action.type === "vote") {
        if (!plan.options.includes(action.venue)) throw new AppInputError("Quán này không nằm trong kèo.");
        assertVenue(venues, action.venue);
        plan.voted = action.venue;
      } else {
        if (!plan.voted) throw new AppInputError("Hãy chọn một quán trước khi chốt.");
        assertVenue(venues, plan.voted);
        plan.winner = plan.voted;
        plan.closed = true;
      }
      return;
    }
    case "submit": {
      if (action.venue) assertVenue(venues, action.venue);
      const duplicate = account.submissions.some((item) => item.kind === action.kind && item.venueId === action.venue
        && item.title === action.title && now.getTime() - Date.parse(item.date) < 10_000);
      if (duplicate) throw new AppInputError("Bạn vừa lưu nội dung này.");
      account.submissions.unshift({
        id: crypto.randomUUID(), kind: action.kind, venueId: action.venue, title: action.title,
        detail: action.detail, address: action.address, area: action.area, category: action.category, price: action.price,
        opens: action.opens, closes: action.closes, source: action.source, rating: action.rating,
        image: action.image, date: now.toISOString(), status: "pending",
      });
      return;
    }
    case "moderate": {
      const item = account.submissions.find((entry) => entry.id === action.id && entry.status === "pending");
      if (!item) throw new AppInputError("Nội dung đã được xử lý hoặc không tồn tại.");
      item.status = action.decision;
      item.reviewedAt = now.toISOString();
      if (action.decision === "approved") account.points += item.kind === "venue" ? 20 : 10;
    }
  }
}

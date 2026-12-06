import {
  freeSearchLimit, plusCost, plusDays,
  type AccountIdentity, type AppData, type Group, type Plan, type Submission,
} from "./app-model";
import { actions, type AppAction } from "./app-schema";
import { seedVenues } from "./catalog";

type AccountData = {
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
  plans: Plan[];
};

const vietnamDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" });
const hasPlus = (account: AccountData, now: Date) => Boolean(account.plusUntil && account.plusUntil > now.toISOString());

function newAccount(identity: AccountIdentity): AccountData {
  return {
    identity, points: 0, plusUntil: null, searchDay: "", searches: 0,
    saved: [], following: [], answers: null, submissions: [], groups: [], plans: [],
  };
}

function approvedVenues(approved: Submission[]) {
  const venues = new Map(seedVenues.map((venue) => [venue.id, venue]));
  for (const entry of approved) {
    if (entry.kind !== "venue") continue;
    venues.set(entry.id, {
      id: entry.id, name: entry.title, kind: entry.category, address: entry.address, price: entry.price,
      rating: null, distance: null, hours: entry.closes ? `Đến ${entry.closes}` : "",
      opens: entry.opens || undefined, closes: entry.closes || undefined,
      sourceUrl: entry.source || undefined, updatedAt: entry.reviewedAt ?? entry.date, community: true,
    });
  }
  for (const entry of approved.toReversed()) {
    const venue = entry.venueId && venues.get(entry.venueId);
    if (!venue) continue;
    const updatedAt = entry.reviewedAt ?? entry.date;
    if (entry.kind === "price") venues.set(venue.id, { ...venue, price: entry.price, updatedAt });
    if (entry.kind === "status" && entry.opens && entry.closes) {
      venues.set(venue.id, { ...venue, hours: `Đến ${entry.closes}`, opens: entry.opens, closes: entry.closes, updatedAt });
    }
  }
  return [...venues.values()];
}

function toAppData(account: AccountData, now: Date): AppData {
  const community = account.submissions.filter((item) => item.status === "approved")
    .sort((left, right) => (right.reviewedAt ?? right.date).localeCompare(left.reviewedAt ?? left.date));
  return {
    viewer: {
      name: account.displayName ?? account.identity.name,
      email: account.identity.email,
      guest: account.identity.guest,
      plus: hasPlus(account, now),
      plusUntil: account.plusUntil,
      points: account.points,
      searches: account.searchDay === vietnamDate.format(now) ? account.searches : 0,
      saved: account.saved,
      following: account.following,
      answers: account.answers,
    },
    venues: approvedVenues(community),
    submissions: account.submissions,
    moderation: account.submissions.filter((item) => item.status === "pending").toReversed(),
    community,
    groups: account.groups,
    plans: account.plans.toSorted((left, right) => Number(left.closed) - Number(right.closed) || right.time.localeCompare(left.time)),
  };
}

function assertVenue(account: AccountData, id: string) {
  if (!seedVenues.some((venue) => venue.id === id)
    && !account.submissions.some((item) => item.id === id && item.kind === "venue" && item.status === "approved")) {
    throw new Error("Không tìm thấy quán này.");
  }
}

function update(account: AccountData, action: AppAction, now: Date) {
  switch (action.type) {
    case "profile":
      account.displayName = action.name;
      return;
    case "bookmark": {
      assertVenue(account, action.venue);
      if (action.kind === "following" && action.checked && !hasPlus(account, now)) {
        throw new Error("Theo dõi cập nhật dành cho thành viên Plus.");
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
      const today = vietnamDate.format(now);
      const count = account.searchDay === today ? account.searches : 0;
      if (count >= freeSearchLimit) throw new Error("Bạn đã hết lượt tìm hôm nay.");
      account.searchDay = today;
      account.searches = count + 1;
      return;
    }
    case "redeem":
    case "tryPlus": {
      const trial = action.type === "tryPlus";
      if (trial && account.plusUntil) throw new Error("Mỗi tài khoản có một lượt thử Plus.");
      if (!trial && account.points < plusCost) throw new Error(`Bạn cần ${plusCost} điểm để đổi Plus.`);
      const time = Math.max(now.getTime(), account.plusUntil ? Date.parse(account.plusUntil) : 0);
      account.plusUntil = new Date(time + plusDays * 86_400_000).toISOString();
      if (!trial) account.points -= plusCost;
      return;
    }
    case "group":
      if (!hasPlus(account, now)) throw new Error("Tạo nhóm dành cho thành viên Plus.");
      account.groups.unshift({ id: crypto.randomUUID(), name: action.name });
      return;
    case "plan": {
      if (!hasPlus(account, now)) throw new Error("Lập kèo dành cho thành viên Plus.");
      const time = Date.parse(`${action.time}:00+07:00`);
      if (!Number.isFinite(time) || time <= now.getTime()) throw new Error("Hãy chọn thời gian trong tương lai.");
      if (new Date(time + 7 * 3_600_000).toISOString().slice(0, 16) !== action.time) throw new Error("Giờ hẹn không hợp lệ.");
      if (action.group && !account.groups.some((group) => group.id === action.group)) throw new Error("Không tìm thấy nhóm đã chọn.");
      action.venues.forEach((venue) => assertVenue(account, venue));
      account.plans.unshift({
        id: crypto.randomUUID(), title: action.title, time: action.time, group: action.group,
        closed: false, winner: null, voted: null, options: action.venues,
      });
      return;
    }
    case "vote":
    case "closePlan": {
      const plan = account.plans.find((item) => item.id === action.plan);
      if (!plan || plan.closed) throw new Error("Kèo này đã chốt hoặc không tồn tại.");
      if (action.type === "vote") {
        if (!plan.options.includes(action.venue)) throw new Error("Quán này không nằm trong kèo.");
        plan.voted = action.venue;
      } else {
        if (!plan.voted) throw new Error("Hãy chọn một quán trước khi chốt.");
        plan.winner = plan.voted;
        plan.closed = true;
      }
      return;
    }
    case "submit": {
      if (action.venue) assertVenue(account, action.venue);
      const duplicate = account.submissions.some((item) => item.kind === action.kind && item.venueId === action.venue
        && item.title === action.title && now.getTime() - Date.parse(item.date) < 10_000);
      if (duplicate) throw new Error("Bạn vừa lưu nội dung này.");
      account.submissions.unshift({
        id: crypto.randomUUID(), kind: action.kind, venueId: action.venue, title: action.title,
        detail: action.detail, address: action.address, category: action.category, price: action.price,
        opens: action.opens, closes: action.closes, source: action.source, rating: action.rating,
        image: action.image, date: now.toISOString(), status: "pending",
      });
      return;
    }
    case "moderate": {
      const item = account.submissions.find((entry) => entry.id === action.id && entry.status === "pending");
      if (!item) throw new Error("Nội dung đã được xử lý hoặc không tồn tại.");
      item.status = action.decision;
      item.reviewedAt = now.toISOString();
      if (action.decision === "approved") account.points += item.kind === "venue" ? 20 : 10;
    }
  }
}

const storeName = "accounts";

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error("Trình duyệt không hỗ trợ IndexedDB."));
      return;
    }
    const request = indexedDB.open("lacalo", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: "identity.id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function localApp(identity: AccountIdentity, action?: AppAction): Promise<AppData> {
  const parsed = action ? actions.safeParse(action) : null;
  if (parsed && !parsed.success) {
    const issue = parsed.error.issues.find((entry) => entry.code === "custom");
    throw new Error(issue && !issue.message.startsWith("Invalid") ? issue.message : "Bạn hãy kiểm tra lại các thông tin đã nhập.");
  }
  const db = await openDatabase();
  try {
    return await new Promise<AppData>((resolve, reject) => {
      // Read and write in one transaction so tabs cannot overwrite updates from another tab.
      const transaction = db.transaction(storeName, "readwrite");
      const accounts = transaction.objectStore(storeName);
      const request = accounts.get(identity.id);
      let result: AppData;
      let updateError: unknown;
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(updateError ?? transaction.error ?? new Error("Không lưu được dữ liệu trong trình duyệt."));
      request.onsuccess = () => {
        try {
          const previous = request.result as AccountData | undefined;
          const account = previous ?? newAccount(identity);
          const identityChanged = account.identity.name !== identity.name || account.identity.email !== identity.email;
          account.identity = identity;
          const now = new Date();
          if (parsed?.success) update(account, parsed.data, now);
          result = toAppData(account, now);
          if (!previous || identityChanged || parsed?.success) accounts.put(account);
        } catch (error) {
          updateError = error;
          transaction.abort();
        }
      };
    });
  } finally {
    db.close();
  }
}

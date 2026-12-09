import type { Venue } from "./catalog";

export type SubmissionKind = "venue" | "review" | "status" | "price";
export type SubmissionStatus = "pending" | "approved" | "rejected";

export type Submission = {
  id: string;
  kind: SubmissionKind;
  venueId: string | null;
  title: string;
  detail: string;
  address: string;
  area?: string;
  category: string;
  price: string;
  opens: string;
  closes: string;
  source: string;
  rating: number | null;
  image: string | null;
  date: string;
  reviewedAt?: string;
  status: SubmissionStatus;
};

export type Group = {
  id: string;
  name: string;
};

export type Plan = {
  id: string;
  title: string;
  time: string;
  group: string | null;
  closed: boolean;
  winner: string | null;
  voted: string | null;
  options: string[];
};

export type PlanWithVotes = Plan & { voteCounts: Record<string, number> };

export type AccountIdentity = {
  id: string;
  name: string;
  email?: string;
  guest: boolean;
};

export type SessionInfo = {
  googleEnabled: boolean;
  guestEnabled: boolean;
  account: AccountIdentity | null;
};

export type Viewer = {
  name: string;
  email?: string;
  guest: boolean;
  admin: boolean;
  plus: boolean;
  plusUntil: string | null;
  points: number;
  searchDay: string;
  searches: number;
  saved: string[];
  following: string[];
  answers: string[][] | null;
};

export type AppData = {
  viewer: Viewer;
  venues: Venue[];
  submissions: Submission[];
  moderation: Submission[];
  community: Submission[];
  groups: Group[];
  plans: PlanWithVotes[];
  venueImages: string[];
  legacyImported: boolean;
};

export const labels: Record<SubmissionKind, string> = {
  venue: "Đóng góp quán",
  review: "Review",
  status: "Báo tình trạng",
  price: "Cập nhật giá",
};

export const submissionStatus: Record<SubmissionStatus, string> = {
  pending: "Đang chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
};

export const freeSearchLimit = 1;
export const plusCost = 150;
export const plusDays = 30;

const vietnamDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
});

export function formatVietnamDay(date: Date) {
  return vietnamDay.format(date);
}

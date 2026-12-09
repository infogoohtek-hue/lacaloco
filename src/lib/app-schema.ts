import { z } from "zod";
import { quizQuestions } from "./quiz";
import { venueAvatarIds } from "./venue-avatars";

const short = (max: number) => z.string().trim().min(1).max(max);
const optional = (max: number) => z.string().trim().max(max).default("");
const id = z.string().regex(/^[a-z0-9-]{1,120}$/);
export const sharedPlanId = z.uuidv4();
export const sharedPlanVote = z.object({ plan: sharedPlanId, venue: id });
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")).default("");
const source = z.string().max(500).trim().refine((value) => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}).default("");

const answers = z.array(z.array(z.string()).max(20)).length(quizQuestions.length).refine(
  (value) => value.every((step, index) => (quizQuestions[index].multiple || step.length <= 1)
    && new Set(step).size === step.length
    && step.every((option) => quizQuestions[index].options.includes(option))),
);

export const actions = z.discriminatedUnion("type", [
  z.object({ type: z.literal("profile"), name: short(80) }),
  z.object({ type: z.literal("search"), query: short(500) }),
  z.object({ type: z.literal("bookmark"), venue: id, kind: z.enum(["saved", "following"]), checked: z.boolean() }),
  z.object({ type: z.literal("quiz"), answers }),
  z.object({ type: z.literal("redeem") }),
  z.object({ type: z.literal("tryPlus") }),
  z.object({ type: z.literal("group"), name: short(80) }),
  z.object({
    type: z.literal("plan"), title: short(100), time: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/),
    group: id.nullable(), venues: z.array(id).min(2).max(5).refine((items) => new Set(items).size === items.length),
  }),
  z.object({ type: z.literal("vote"), plan: id, venue: id }),
  z.object({ type: z.literal("closePlan"), plan: id }),
  z.object({ type: z.literal("moderate"), id, decision: z.enum(["approved", "rejected"]) }),
  z.object({ type: z.literal("deleteVenue"), id }),
  z.object({
    type: z.literal("saveVenue"), id: id.nullable(), name: short(140), kind: short(160),
    address: short(240), area: short(100), price: optional(80), hours: optional(120),
    opens: time, closes: time, phone: optional(32), source, image: z.string().max(500).nullable(),
    avatar: z.enum(venueAvatarIds).nullable().optional(),
  }).refine(({ opens, closes }) => !opens || (closes && opens !== closes),
    "Hãy kiểm tra lại giờ mở và giờ đóng."),
  z.object({
    type: z.literal("submit"), kind: z.enum(["venue", "review", "status", "price"]), venue: id.nullable(),
    title: short(140), detail: optional(1200), address: optional(240), category: optional(160),
    price: optional(80), opens: time, closes: time, source, rating: z.number().int().min(1).max(5).nullable().default(null),
    area: optional(100),
    image: z.string().max(700_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/).nullable().default(null),
  }).superRefine((value, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (value.kind === "venue") {
      if (!value.address || !value.category || !value.price || value.venue) fail("Hãy điền tên, địa chỉ, loại món và giá cho quán.");
      if (Boolean(value.opens) !== Boolean(value.closes) || (value.opens && value.opens === value.closes)) fail("Hãy điền cả giờ mở và giờ đóng khác nhau.");
    } else if (!value.venue) {
      fail("Hãy chọn quán.");
    } else if (value.kind === "price" && !value.price) {
      fail("Hãy nhập mức giá mới.");
    } else if (value.kind === "status" && (!value.detail || Boolean(value.opens) !== Boolean(value.closes) || (value.opens && value.opens === value.closes))) {
      fail("Hãy nhập tình trạng quán và điền đủ hai mốc giờ nếu có.");
    } else if (value.kind === "review" && (!value.detail || !value.rating)) {
      fail("Hãy viết nhận xét và cho điểm quán.");
    }
  }),
]);

export type AppAction = z.infer<typeof actions>;

export function requiresAdmin(type: unknown) {
  return type === "moderate" || type === "saveVenue" || type === "deleteVenue";
}


const oldPlan = z.object({
  id, title: short(100),
  time: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/).refine((value) => {
    const timestamp = Date.parse(value + ":00+07:00");
    return Number.isFinite(timestamp) && new Date(timestamp + 7 * 3_600_000).toISOString().slice(0, 16) === value;
  }),
  group: id.nullable(), closed: z.boolean(), winner: id.nullable(), voted: id.nullable(),
  options: z.array(id).min(2).max(5).refine((items) => new Set(items).size === items.length),
});

export const browserImport = z.object({
  type: z.literal("importBrowserData"),
  snapshot: z.object({
    displayName: short(80).optional(),
    saved: z.array(id).max(1000).default([]),
    following: z.array(id).max(1000).default([]),
    answers: answers.nullish().transform((value) => value ?? undefined),
    groups: z.array(z.object({ id, name: short(80) })).max(300).default([]),
    plans: z.array(oldPlan).max(500).default([]),
  }),
});

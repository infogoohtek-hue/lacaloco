import { z } from "zod";
import { quizQuestions } from "./quiz";

const short = (max: number) => z.string().trim().min(1).max(max);
const optional = (max: number) => z.string().trim().max(max).default("");
const id = z.string().regex(/^[a-z0-9-]{1,120}$/);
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
  z.object({
    type: z.literal("submit"), kind: z.enum(["venue", "review", "status", "price"]), venue: id.nullable(),
    title: short(140), detail: optional(1200), address: optional(240), category: optional(160),
    price: optional(80), opens: time, closes: time, source, rating: z.number().int().min(1).max(5).nullable().default(null),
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

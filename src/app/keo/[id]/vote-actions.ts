"use server";

import { refresh } from "next/cache";
import { AppInputError } from "@/lib/account-data";
import { sharedPlanVote } from "@/lib/app-schema";
import { saveSharedPlanVote } from "@/lib/mongo-app";
import { planVoter } from "@/lib/plan-voter";

export type VoteFeedback = { message: string; error?: boolean } | null;

export async function submitSharedVote(_previous: VoteFeedback, form: FormData): Promise<VoteFeedback> {
  const vote = sharedPlanVote.safeParse({ plan: form.get("plan"), venue: form.get("venue") });
  if (!vote.success) return { message: "Hãy chọn một quán để bình chọn.", error: true };

  try {
    await saveSharedPlanVote(vote.data.plan, vote.data.venue, await planVoter(true));
    refresh();
    return { message: "Đã lưu phiếu bình chọn của bạn." };
  } catch (error) {
    if (error instanceof AppInputError) {
      refresh();
      return { message: error.message, error: true };
    }
    console.error("La Cà Lô Cồ shared vote failed", error instanceof Error ? error.name : "unknown");
    return { message: "Chưa lưu được phiếu bình chọn. Bạn hãy thử lại.", error: true };
  }
}

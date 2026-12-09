import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { sharedPlanId } from "./app-schema";
import { requestAccount } from "./request-account";

const voterCookie = "lacalo-plan-voter";

export async function planVoter(create = false) {
  const [account, cookieStore] = await Promise.all([requestAccount(), cookies()]);
  const saved = sharedPlanId.safeParse(cookieStore.get(voterCookie)?.value);
  let browserId = saved.success ? saved.data : null;

  if (create && !browserId) {
    browserId = randomUUID();
    const forwardedProtocol = (await headers()).get("x-forwarded-proto");
    cookieStore.set(voterCookie, browserId, {
      httpOnly: true, sameSite: "lax", path: "/keo",
      secure: forwardedProtocol === "https" || Boolean(process.env.AUTH_URL?.startsWith("https://")),
      maxAge: 60 * 60 * 24 * 180,
    });
  }

  return { accountId: account?.id ?? null, browserId };
}

export type PlanVoter = Awaited<ReturnType<typeof planVoter>>;

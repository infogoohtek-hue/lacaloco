import { googleEnabled, guestEnabled } from "@/auth";
import type { SessionInfo } from "@/lib/app-model";
import { authenticatedAccount } from "@/lib/request-account";

export async function GET() {
  const result: SessionInfo = {
    googleEnabled,
    guestEnabled,
    account: await authenticatedAccount(),
  };
  return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
}

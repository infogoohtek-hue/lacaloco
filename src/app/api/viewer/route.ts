import { auth, googleEnabled, guestEnabled } from "@/auth";
import type { SessionInfo } from "@/lib/app-model";

export async function GET() {
  const session = googleEnabled ? await auth() : null;
  const user = session?.user;
  const result: SessionInfo = {
    googleEnabled,
    guestEnabled,
    account: user?.id && user.email ? {
      id: `google:${user.id}`,
      name: user.name?.trim() || user.email.split("@")[0],
      email: user.email,
      guest: false,
    } : null,
  };
  return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
}

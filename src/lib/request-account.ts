import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { adminEnabled, auth, authEnabled, envAdminId, googleEnabled, guestEnabled } from "@/auth";
import type { AccountIdentity } from "./app-model";

const guestCookie = "lacalo-guest";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export async function authenticatedAccount(): Promise<AccountIdentity | null> {
  const user = authEnabled ? (await auth())?.user : null;
  if (adminEnabled && user?.id === envAdminId) {
    return { id: envAdminId, name: "Quản trị viên", guest: false };
  }
  if (googleEnabled && user?.id && user.email) {
    return { id: "google:" + user.id, name: user.name?.trim() || user.email.split("@")[0], email: user.email, guest: false };
  }
  return null;
}

export async function requestAccount(): Promise<AccountIdentity | null> {
  const account = await authenticatedAccount();
  if (account) return account;
  const guest = guestEnabled ? (await cookies()).get(guestCookie)?.value : undefined;
  return guest && uuid.test(guest) ? guestIdentity(guest) : null;
}

function guestIdentity(value: string): AccountIdentity {
  return { id: "guest:" + value, name: "Khách la cà", guest: true };
}

export async function startGuest(request: Request) {
  const existing = await requestAccount();
  if (existing) return existing;

  const id = randomUUID();
  (await cookies()).set(guestCookie, id, {
    httpOnly: true, sameSite: "lax", path: "/",
    maxAge: 60 * 60 * 24 * 180,
    secure: new URL(process.env.AUTH_URL || request.url).protocol === "https:",
  });
  return guestIdentity(id);
}

export function isAdmin(identity: AccountIdentity) {
  if (adminEnabled && identity.id === envAdminId && !identity.guest) return true;
  if (identity.guest || !identity.email) return false;
  const emails = (process.env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((email) => email.trim());
  return emails.includes(identity.email.toLowerCase());
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const expected = new URL(process.env.AUTH_URL || request.url).origin;
  return !origin || origin === expected || origin === new URL(request.url).origin;
}

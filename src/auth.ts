import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

const adminUsername = process.env.ADMIN_USERNAME?.trim();
const adminPassword = process.env.ADMIN_PASSWORD;
const authSecret = process.env.AUTH_SECRET;
export const adminProvider = "admin-credentials";
export const envAdminId = "admin:env";
const adminVersion = authSecret && adminUsername && adminPassword
  ? createHmac("sha256", authSecret).update(JSON.stringify([adminUsername, adminPassword])).digest("hex")
  : null;
export const adminEnabled = Boolean(adminVersion);

export const googleEnabled = Boolean(
  process.env.AUTH_SECRET && process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);
export const authEnabled = googleEnabled || adminEnabled;

export const guestEnabled = process.env.ALLOW_GUEST === undefined
  ? !googleEnabled
  : process.env.ALLOW_GUEST === "true";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    ...(googleEnabled ? [Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      checks: ["pkce", "state", "nonce"],
    })] : []),
    ...(adminVersion && adminPassword ? [Credentials({
      id: adminProvider,
      credentials: { username: { type: "text" }, password: { type: "password" } },
      authorize({ username, password }) {
        if (typeof username !== "string" || typeof password !== "string" || username.length > 120 || password.length > 1024) return null;
        const digest = (value: string) => createHash("sha256").update(value).digest();
        const validPassword = timingSafeEqual(digest(password), digest(adminPassword));
        return username.trim() === adminUsername && validPassword
          ? { id: envAdminId, name: "Quản trị viên" }
          : null;
      },
    })] : []),
  ],
  pages: { signIn: "/", error: "/" },
  session: { strategy: "jwt" },
  callbacks: {
    signIn({ account, profile, user }) {
      if (account?.provider === adminProvider) return adminEnabled && user.id === envAdminId;
      return account?.provider === "google" && profile?.email_verified === true;
    },
    jwt({ token, account }) {
      if (account?.provider === "google") token.sub = account.providerAccountId;
      if (account?.provider === adminProvider) {
        token.adminVersion = adminVersion;
        token.adminExpiresAt = Date.now() + 8 * 60 * 60 * 1000;
      }
      if (token.sub === envAdminId && (!adminVersion || token.adminVersion !== adminVersion
        || typeof token.adminExpiresAt !== "number" || token.adminExpiresAt <= Date.now())) return null;
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});

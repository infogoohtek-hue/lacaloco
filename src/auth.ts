import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export const googleEnabled = Boolean(
  process.env.AUTH_SECRET && process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

export const guestEnabled = process.env.ALLOW_GUEST === undefined
  ? !googleEnabled
  : process.env.ALLOW_GUEST === "true";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: googleEnabled ? [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      checks: ["pkce", "state", "nonce"],
    }),
  ] : [],
  pages: { signIn: "/", error: "/" },
  session: { strategy: "jwt" },
  callbacks: {
    signIn({ account, profile }) {
      return account?.provider === "google" && profile?.email_verified === true;
    },
    jwt({ token, account }) {
      if (account?.provider === "google") token.sub = account.providerAccountId;
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});

import type { DefaultSession, NextAuthConfig } from "next-auth";
import { perfilDe } from "@/lib/perfil";

declare module "next-auth" {
  interface Session {
    user: {
      perfil?: "ADMIN" | "INVERSOR";
    } & DefaultSession["user"];
  }
}

type TokenConPerfil = { email?: string | null; perfil?: "ADMIN" | "INVERSOR" };

export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/",
    verifyRequest: "/revisa-email",
    error: "/",
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      const sessionToken = token as TokenConPerfil;
      const email = user?.email ?? sessionToken.email;
      if (typeof email === "string") sessionToken.perfil = perfilDe(email);
      return token;
    },
    async session({ session, token }) {
      if (session.user) session.user.perfil = (token as TokenConPerfil).perfil;
      return session;
    },
  },
} satisfies NextAuthConfig;

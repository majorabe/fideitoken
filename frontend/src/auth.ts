import { randomInt } from "crypto";
import NextAuth from "next-auth";
import Nodemailer from "next-auth/providers/nodemailer";
import { createTransport } from "nodemailer";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { perfilDe } from "@/lib/perfil";
import { ensureProfileAndWallet } from "@/lib/devWallet";

function codigoDeSeis() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

function correoDeCodigo(token: string) {
  const digitos = token;
  const text = [
    "FideiToken",
    "",
    "Introduce tu código de acceso",
    "",
    `Hemos enviado un código de 6 dígitos: ${token}`,
    "Escribilo en la misma pantalla. Vence en 10 minutos.",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="es">
  <body style="margin:0;padding:0;background:#f7f4fc;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f4fc;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:420px;background:#ffffff;border:1px solid #ede9fe;border-radius:12px;box-shadow:0 1px 3px rgba(109,40,217,0.1);">
            <tr>
              <td style="padding:32px 28px;font-family:'DM Sans','Segoe UI',sans-serif;color:#171022;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="width:32px;height:32px;background:#7e22ce;border-radius:8px;text-align:center;vertical-align:middle;font-family:Poppins,'Segoe UI',sans-serif;font-size:13px;font-weight:700;color:#ffffff;">FT</td>
                    <td style="padding-left:10px;font-family:Poppins,'Segoe UI',sans-serif;font-size:16px;font-weight:600;color:#0f172a;">FideiToken</td>
                  </tr>
                </table>
                <h1 style="margin:28px 0 8px;font-family:Poppins,'Segoe UI',sans-serif;font-size:22px;line-height:1.3;font-weight:700;color:#171022;">Introduce tu código de acceso</h1>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.5;color:#475569;">Hemos enviado un código de 6 dígitos. Escribilo en la misma pantalla.</p>
                <div style="border:1px solid #e2e8f0;border-radius:12px;padding:18px 12px 18px 22px;text-align:center;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:28px;font-weight:600;letter-spacing:0.4em;color:#7e22ce;">${digitos}</div>
                <p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:#64748b;">Vence en 10 minutos.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { text, html };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    Nodemailer({
      server: process.env.EMAIL_SERVER,
      from: process.env.EMAIL_FROM,
      maxAge: 10 * 60,
      generateVerificationToken: codigoDeSeis,
      async sendVerificationRequest({ identifier, token, provider }) {
        const transport = createTransport(provider.server);
        const correo = correoDeCodigo(token);
        const result = await transport.sendMail({
          to: identifier,
          from: provider.from,
          subject: "Tu código de acceso de FideiToken",
          text: correo.text,
          html: correo.html,
        });
        const failed = [...(result.rejected ?? []), ...(result.pending ?? [])].filter(Boolean);
        if (failed.length) {
          throw new Error(`No se pudo enviar el código a ${failed.join(", ")}`);
        }
      },
    }),
  ],
  events: {
    async signIn({ user }) {
      if (!user.id || !user.email) return;
      await ensureProfileAndWallet(user.id, user.email, perfilDe(user.email));
    },
  },
});

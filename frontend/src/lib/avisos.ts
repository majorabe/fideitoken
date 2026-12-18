import { createTransport } from "nodemailer";
import { prisma } from "@/lib/prisma";

export async function avisar(
  userId: string,
  email: string | null | undefined,
  aviso: { titulo: string; cuerpo: string; href?: string }
) {
  await prisma.notificacion.create({
    data: {
      userId,
      titulo: aviso.titulo,
      cuerpo: aviso.cuerpo,
      href: aviso.href ?? "",
    },
  });
  if (!email || !process.env.EMAIL_SERVER) return;
  try {
    const transport = createTransport(process.env.EMAIL_SERVER);
    await transport.sendMail({
      to: email,
      from: process.env.EMAIL_FROM || "FideiToken <no-reply@localhost>",
      subject: aviso.titulo,
      text: `${aviso.titulo}\n\n${aviso.cuerpo}\n`,
    });
  } catch {
    /* La campana muestra el aviso aunque el correo no salga. */
  }
}

import { prisma } from "@/lib/prisma";
import { avisar } from "@/lib/avisos";
import { aEntero, calcularTokens, PAGO_PRUEBA } from "@/lib/inversionCalculo";
import { mintear } from "@/lib/reglas";

export { PAGO_PRUEBA };

export async function crearSuscripcion(email: string, fideicomisoId: string, monto: string, acepta: boolean) {
  if (!acepta) throw new Error("Tenés que aceptar el contrato para continuar.");
  const user = await prisma.user.findUnique({ where: { email }, include: { kyc: true } });
  if (!user?.kyc?.habilitado || !user.walletAddress) throw new Error("Primero activá tu cuenta.");
  const fideicomiso = await prisma.fideicomiso.findUnique({ where: { id: fideicomisoId } });
  if (!fideicomiso?.token || fideicomiso.estadoAlta !== "DESPLEGADO") throw new Error("Ese fideicomiso no está abierto.");
  if (!fideicomiso.valorNominal) throw new Error("Este fideicomiso todavía no publica el valor de cada token.");
  const calculo = calcularTokens(monto, fideicomiso.valorNominal, fideicomiso.decimales);
  if (!calculo) throw new Error("Ese monto no compra una cantidad exacta de tokens. Probá con un múltiplo del valor de cada token.");
  if (fideicomiso.minimoInversor) {
    const minimo = aEntero(fideicomiso.minimoInversor, fideicomiso.decimales);
    if (minimo && calculo.unidades < minimo) {
      throw new Error(`El mínimo de este fideicomiso es ${fideicomiso.minimoInversor} tokens.`);
    }
  }
  const referencia = `FT-${Date.now().toString(36).toUpperCase()}`;
  const creada = await prisma.suscripcion.create({
    data: {
      userId: user.id,
      fideicomisoId: fideicomiso.id,
      monto: monto.trim(),
      tokens: calculo.texto,
      referencia,
    },
  });
  await avisar(user.id, user.email, {
    titulo: "Registramos tu intención de inversión",
    cuerpo: `Anotamos ${monto.trim()} ${fideicomiso.moneda || ""} para ${fideicomiso.nombre}. La referencia de pago es ${referencia}. Cuando confirmemos el pago, vas a ver los tokens en Mis inversiones.`,
    href: `/fideicomisos/${fideicomiso.id}`,
  });
  return { ...creada, nombre: fideicomiso.nombre, moneda: fideicomiso.moneda, ...PAGO_PRUEBA };
}

export async function confirmarPago(id: string) {
  const fila = await prisma.suscripcion.findUnique({
    where: { id },
    include: { user: true, fideicomiso: true },
  });
  if (!fila) throw new Error("No encuentro esa suscripción.");
  if (fila.estado === "EMITIDA") throw new Error("Esos tokens ya se emitieron.");
  if (!fila.fideicomiso.token) throw new Error("Ese fideicomiso no tiene token.");
  if (!fila.user.walletAddress) throw new Error("El inversor no tiene cuenta para recibir tokens.");
  if (fila.estado === "PENDIENTE_PAGO") {
    await prisma.suscripcion.update({ where: { id }, data: { estado: "PAGO_RECIBIDO" } });
  }
  const resultado = await mintear(fila.fideicomiso.token, fila.user.walletAddress, fila.tokens);
  const actualizada = await prisma.suscripcion.update({
    where: { id },
    data: { estado: "EMITIDA", txHash: resultado.hash },
  });
  await avisar(fila.user.id, fila.user.email, {
    titulo: "Ya tenés los tokens",
    cuerpo: `Emitimos ${fila.tokens} tokens de ${fila.fideicomiso.nombre}. Los vas a ver en Mis inversiones.`,
    href: "/cuenta",
  });
  return actualizada;
}

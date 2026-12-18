import { Contract, JsonRpcProvider, formatEther } from "ethers";
import { listarDistribuciones } from "@/lib/distribuciones";
import { prisma } from "@/lib/prisma";
import { situacionInversor } from "@/lib/pasoInversor";
import { valorEnMoneda } from "@/lib/inversionCalculo";
import { formatTokenAmount } from "@/utils/formatting";

function red() {
  const rpc = (process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545").replace("localhost", "127.0.0.1");
  return new JsonRpcProvider(rpc, 31337, { staticNetwork: true, cacheTimeout: -1 });
}

function gasVisible(wei: bigint) {
  const [entero, frac = ""] = formatEther(wei).split(".");
  return `${entero},${(frac + "0000").slice(0, 4)} ETH`;
}

export async function cargarPanel(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      kyc: true,
      suscripciones: { include: { fideicomiso: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!user) return null;

  const inversiones: {
    id: string;
    nombre: string;
    simbolo: string;
    tokens: string;
    valor: string | null;
    moneda: string;
    participacion: string;
  }[] = [];
  let gas = "0,0000 ETH";
  if (user.walletAddress) {
    const provider = red();
    try {
      gas = gasVisible(await provider.getBalance(user.walletAddress));
    } catch {
      gas = "No disponible";
    }
    const filas = await prisma.fideicomiso.findMany({ where: { estadoAlta: "DESPLEGADO", NOT: { token: null } } });
    for (const fila of filas) {
      if (!fila.token) continue;
      try {
        const token = new Contract(
          fila.token,
          ["function balanceOf(address) view returns (uint256)", "function totalSupply() view returns (uint256)", "function decimals() view returns (uint8)"],
          provider
        );
        const [balance, supply, decimalesRaw] = await Promise.all([
          token.balanceOf(user.walletAddress) as Promise<bigint>,
          token.totalSupply() as Promise<bigint>,
          token.decimals() as Promise<number>,
        ]);
        if (balance === 0n) continue;
        const decimales = Number(decimalesRaw);
        const participacion = supply === 0n ? "0%" : `${(Number((balance * 10000n) / supply) / 100).toFixed(2).replace(".", ",")}%`;
        inversiones.push({
          id: fila.id,
          nombre: fila.nombre,
          simbolo: fila.simbolo,
          tokens: formatTokenAmount(balance, decimales),
          valor: valorEnMoneda(balance, decimales, fila.valorNominal),
          moneda: fila.moneda,
          participacion,
        });
      } catch {
        /* Si la red no responde, esa fila no se muestra. */
      }
    }
  }

  const cobros = user.walletAddress ? await listarDistribuciones(undefined, user.walletAddress).catch(() => []) : [];
  const invirtio = inversiones.length > 0 || user.suscripciones.some((item) => item.estado === "EMITIDA");
  const situacion = situacionInversor(user.kyc ? { estado: user.kyc.estado, habilitado: user.kyc.habilitado } : null, invirtio);

  return {
    email: user.email ?? email,
    bienvenidaVista: user.bienvenidaVista,
    wallet: user.walletAddress,
    gas,
    kyc: user.kyc
      ? {
          nombre: user.kyc.nombre,
          apellido: user.kyc.apellido,
          documento: user.kyc.documento,
          fechaNacimiento: user.kyc.fechaNacimiento,
          pais: user.kyc.pais,
          domicilio: user.kyc.domicilio,
          origenFondos: user.kyc.origenFondos,
          pep: user.kyc.pep,
          archivoNombre: user.kyc.archivoNombre,
          dniDorsoNombre: user.kyc.dniDorsoNombre,
          estado: user.kyc.estado,
          motivo: user.kyc.motivo,
          habilitado: user.kyc.habilitado,
        }
      : null,
    situacion,
    inversiones,
    suscripciones: user.suscripciones.map((item) => ({
      id: item.id,
      nombre: item.fideicomiso.nombre,
      monto: item.monto,
      moneda: item.fideicomiso.moneda,
      tokens: item.tokens,
      referencia: item.referencia,
      estado: item.estado,
    })),
    cobros: cobros.map((item) => ({
      id: item.id,
      nombre: item.nombre || "Fideicomiso",
      parte: item.parte,
      yaReclamo: item.yaReclamo,
    })),
  };
}

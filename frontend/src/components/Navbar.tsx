/**
 * Barra superior: marca, red, rol de la sesión y salida.
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useWeb3 } from "@/hooks/useWeb3";
import { WalletConnectButtons, WalletMark } from "@/components/WalletMark";
import { shortAddress } from "@/utils/formatting";
import { BotonAyudaNavbar } from "@/components/AyudaAdmin";
import { CampanaAvisos } from "@/components/CampanaAvisos";
import { etiquetaCuentaAnvil } from "@/lib/cuentasAnvil";

const PANTALLAS_DE_ENTRADA = new Set(["/", "/revisa-email", "/entrar"]);

export function Navbar() {
  const pathname = usePathname();
  const mostrarCartera = !PANTALLAS_DE_ENTRADA.has(pathname);
  const { data: session } = useSession();
  const { user, disconnectWallet } = useWeb3();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const chainId = user.chainId || Number(process.env.NEXT_PUBLIC_CHAIN_ID || 31337);
  const onAnvil = chainId === 31337;
  const red = onAnvil ? "Red local" : `Red: ${chainId}`;
  const esAdmin = session?.user?.perfil === "ADMIN";
  const sesion = esAdmin ? "Sesión: Administración" : session?.user?.perfil === "INVERSOR" ? "Sesión: Inversor" : null;
  const sesionAyuda = esAdmin
    ? "Tu email abre el panel. No es un rol de la cadena. Para firmar conectá MetaMask: la cuenta 1 es el agente y la cuenta 0 es la propietaria."
    : "Tu email abre la cuenta del inversor. La wallet se creó con ese email. No hace falta MetaMask.";
  const cuentaFirma = etiquetaCuentaAnvil(user.address);

  async function salir() {
    disconnectWallet();
    setMobileMenuOpen(false);
    await signOut({ callbackUrl: "/" });
  }

  const indicadores = (
    <>
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
          onAnvil
            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
            : "border-amber-200 bg-amber-50 text-amber-800"
        }`}
        title={onAnvil ? "La cartera está en Anvil (31337)" : "La cartera no está en Anvil"}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${onAnvil ? "bg-emerald-500" : "bg-amber-500"}`} />
        {red}
      </span>
      {sesion && (
        <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-800" title={sesionAyuda}>
          {sesion}
        </span>
      )}
    </>
  );

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-700">
            <span className="font-poppins text-sm font-bold text-white">FT</span>
          </div>
          <span className="font-poppins text-base font-semibold tracking-tight text-slate-900">
            FideiToken
          </span>
        </Link>

        {mostrarCartera && (
          <div className="hidden items-center gap-2 md:flex">
            <BotonAyudaNavbar />
            {session?.user?.perfil === "INVERSOR" && (
              <>
                <CampanaAvisos />
                <Link href="/ayuda" className="text-xs font-semibold text-primary-800">
                  ¿Tenés dudas?
                </Link>
              </>
            )}
            {indicadores}
            {session?.user?.perfil === "INVERSOR" ? (
              <button
                type="button"
                onClick={() => void salir()}
                className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                Salir
              </button>
            ) : user.isConnected ? (
              <div className="ml-1 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-1">
                <WalletMark kind={user.walletKind} className="h-5 w-5" />
                <span className="text-xs text-slate-600">{cuentaFirma ?? "Otra cartera"}</span>
                <span className="font-mono text-sm text-slate-800" title={user.address ?? undefined}>
                  {shortAddress(user.address)}
                </span>
                <button
                  type="button"
                  onClick={disconnectWallet}
                  className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-white hover:text-slate-900"
                >
                  Cambiar
                </button>
                <button
                  type="button"
                  onClick={() => void salir()}
                  className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-white hover:text-slate-900"
                >
                  Salir
                </button>
              </div>
            ) : (
              <>
                <WalletConnectButtons soloExtension={esAdmin} />
                {session && (
                  <button
                    type="button"
                    onClick={() => void salir()}
                    className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    Salir
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {mostrarCartera && (
          <div className="flex items-center gap-1 md:hidden">
            <BotonAyudaNavbar />
            <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"
            aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d={mobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}
              />
            </svg>
            </button>
          </div>
        )}
      </div>

      {mostrarCartera && mobileMenuOpen && (
        <div className="border-t border-slate-200 px-4 py-3 md:hidden">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {indicadores}
              {session?.user?.perfil === "INVERSOR" && (
                <>
                  <CampanaAvisos />
                  <Link href="/ayuda" className="text-xs font-semibold text-primary-800" onClick={() => setMobileMenuOpen(false)}>
                    ¿Tenés dudas?
                  </Link>
                </>
              )}
            </div>
            {session?.user?.perfil === "INVERSOR" ? (
              <button type="button" onClick={() => void salir()} className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500">
                Salir
              </button>
            ) : user.isConnected ? (
              <div className="flex items-center justify-between gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-1">
                <span className="inline-flex items-center gap-2">
                  <WalletMark kind={user.walletKind} className="h-5 w-5" />
                  <span className="text-xs text-slate-600">{cuentaFirma ?? "Otra cartera"}</span>
                  <span className="font-mono text-sm text-slate-800" title={user.address ?? undefined}>
                    {shortAddress(user.address)}
                  </span>
                </span>
                <span className="inline-flex">
                  <button type="button" onClick={disconnectWallet} className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500">
                    Cambiar
                  </button>
                  <button type="button" onClick={() => void salir()} className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500">
                    Salir
                  </button>
                </span>
              </div>
            ) : (
              <>
                <WalletConnectButtons soloExtension={esAdmin} fullWidth onConnected={() => setMobileMenuOpen(false)} />
                {session && (
                  <button
                    type="button"
                    onClick={() => void salir()}
                    className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500"
                  >
                    Salir
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

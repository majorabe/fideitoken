/**
 * Barra superior: marca, red detectada, rol y cartera.
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWeb3 } from "@/hooks/useWeb3";
import { useRole, useIsAdmin } from "@/contexts/RoleContext";
import { ROLE_LABELS, ROLE_BADGE_COLORS } from "@/types/roles";
import { WalletConnectButtons, WalletMark } from "@/components/WalletMark";

function formatAddress(addr: string): string {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function networkLabel(chainId: number): string {
  return chainId === 31337 ? "Anvil" : `Red ${chainId}`;
}

const PANTALLAS_DE_ENTRADA = new Set(["/", "/revisa-email", "/entrar"]);

export function Navbar() {
  const pathname = usePathname();
  const mostrarCartera = !PANTALLAS_DE_ENTRADA.has(pathname);
  const { user, disconnectWallet } = useWeb3();
  const roleState = useRole();
  const isAdmin = useIsAdmin();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const roleLabel = roleState.isLoading
    ? "Leyendo…"
    : roleState.error
      ? "Sin leer"
      : ROLE_LABELS[roleState.role] || "Usuario";
  const roleColor = ROLE_BADGE_COLORS[roleState.role] || "bg-slate-100 text-slate-800";
  const onAnvil = user.chainId === 31337;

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

        {mostrarCartera && <div className="hidden items-center gap-2 md:flex">
          {user.isConnected ? (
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
                {networkLabel(user.chainId)}
              </span>

              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${roleColor}`}>
                {roleLabel}
              </span>

              {isAdmin && (
                <Link
                  href="/admin"
                  className="rounded-full px-2.5 py-1 text-xs font-medium text-primary-800 hover:bg-primary-50"
                >
                  Admin
                </Link>
              )}

              <div className="ml-1 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-1">
                <WalletMark kind={user.walletKind} className="h-5 w-5" />
                <span className="font-mono text-sm text-slate-800">
                  {formatAddress(user.address!)}
                </span>
                <button
                  onClick={disconnectWallet}
                  className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-white hover:text-slate-900"
                >
                  Salir
                </button>
              </div>
            </>
          ) : (
            <WalletConnectButtons />
          )}
        </div>}

        {mostrarCartera && <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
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
        </button>}
      </div>

      {mostrarCartera && mobileMenuOpen && (
        <div className="border-t border-slate-200 px-4 py-3 md:hidden">
          {user.isConnected ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                    onAnvil
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${onAnvil ? "bg-emerald-500" : "bg-amber-500"}`} />
                  {networkLabel(user.chainId)}
                </span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${roleColor}`}>
                  {roleLabel}
                </span>
              </div>
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm font-medium text-primary-800"
                >
                  Admin
                </Link>
              )}
              <div className="flex items-center justify-between rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-1">
                <span className="inline-flex items-center gap-2">
                  <WalletMark kind={user.walletKind} className="h-5 w-5" />
                  <span className="font-mono text-sm text-slate-800">
                    {formatAddress(user.address!)}
                  </span>
                </span>
                <button
                  onClick={() => {
                    disconnectWallet();
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500"
                >
                  Salir
                </button>
              </div>
            </div>
          ) : (
            <WalletConnectButtons fullWidth onConnected={() => setMobileMenuOpen(false)} />
          )}
        </div>
      )}
    </nav>
  );
}

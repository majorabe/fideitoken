/**
 * @title Navbar Component
 * @dev Role-aware navigation with admin links
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import { useWeb3 } from "@/hooks/useWeb3";
import { useRole, useIsAdmin } from "@/contexts/RoleContext";
import { ROLE_LABELS, ROLE_BADGE_COLORS } from "@/types/roles";

export function Navbar() {
  const { user, connectWallet, disconnectWallet, addAnvilNetwork } = useWeb3();
  const roleState = useRole();
  const isAdmin = useIsAdmin();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const formatAddress = (addr: string): string => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const getRoleBadgeColor = (): string => {
    return ROLE_BADGE_COLORS[roleState.role] || "bg-slate-100 text-slate-800";
  };

  const getRoleLabel = (): string => {
    return ROLE_LABELS[roleState.role] || "Usuario";
  };

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-primary-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-primary-800 rounded-lg flex items-center justify-center">
              <span className="text-white font-poppins font-bold text-lg">FT</span>
            </div>
            <span className="font-poppins font-bold text-xl text-foreground hidden sm:inline">
              FideiToken
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            {user.isConnected ? (
              <>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wide text-primary-500 font-semibold">Rol</p>
                  <div className={`px-3 py-1 rounded-custom text-sm font-semibold ${getRoleBadgeColor()}`}>
                    {roleState.isLoading ? "Leyendo…" : roleState.error ? "Sin leer" : getRoleLabel()}
                  </div>
                </div>

                {/* Admin Link */}
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="px-4 py-2 rounded-custom bg-primary-100 text-primary-800 font-semibold hover:bg-primary-200 transition-colors"
                  >
                    Panel Admin
                  </Link>
                )}

                {/* Wallet Info */}
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs text-primary-600 font-semibold">Cartera Conectada</p>
                    <p className="text-sm font-bold text-foreground">
                      {formatAddress(user.address!)}
                    </p>
                  </div>
                  <button
                    onClick={disconnectWallet}
                    className="px-4 py-2 rounded-custom bg-red-100 text-red-700 font-semibold hover:bg-red-200 transition-colors text-sm"
                  >
                    Desconectar
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  onClick={addAnvilNetwork}
                  className="px-4 py-2 rounded-custom bg-secondary text-primary-700 font-semibold hover:bg-primary-100 transition-colors text-sm"
                >
                  Agregar Red Anvil
                </button>
                <button
                  onClick={connectWallet}
                  className="px-4 py-2 rounded-custom bg-primary-600 text-white font-semibold hover:bg-primary-700 transition-colors"
                >
                  Conectar Cartera
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-primary-100 transition-colors"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d={
                  mobileMenuOpen
                    ? "M6 18L18 6M6 6l12 12"
                    : "M4 6h16M4 12h16M4 18h16"
                }
              />
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-4 pt-4 border-t border-primary-200 space-y-3">
            {user.isConnected ? (
              <>
                {/* Role Badge Mobile */}
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-primary-500 font-semibold mb-1">Rol</p>
                  <div className={`px-3 py-1 rounded-custom text-sm font-semibold w-fit ${getRoleBadgeColor()}`}>
                    {roleState.isLoading ? "Leyendo…" : roleState.error ? "Sin leer" : getRoleLabel()}
                  </div>
                </div>

                {/* Admin Link Mobile */}
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-2 rounded-custom bg-primary-100 text-primary-800 font-semibold hover:bg-primary-200 transition-colors text-center"
                  >
                    Panel Admin
                  </Link>
                )}

                {/* Wallet Info Mobile */}
                <div className="bg-primary-50 p-3 rounded-custom">
                  <p className="text-xs text-primary-600 font-semibold mb-1">Cartera Conectada</p>
                  <p className="text-sm font-bold text-foreground mb-3">
                    {formatAddress(user.address!)}
                  </p>
                  <button
                    onClick={() => {
                      disconnectWallet();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 rounded-custom bg-red-100 text-red-700 font-semibold hover:bg-red-200 transition-colors text-sm"
                  >
                    Desconectar
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    addAnvilNetwork();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full px-4 py-2 rounded-custom bg-secondary text-primary-700 font-semibold hover:bg-primary-100 transition-colors text-sm"
                >
                  Agregar Red Anvil
                </button>
                <button
                  onClick={() => {
                    connectWallet();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full px-4 py-2 rounded-custom bg-primary-600 text-white font-semibold hover:bg-primary-700 transition-colors"
                >
                  Conectar Cartera
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}

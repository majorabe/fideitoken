/**
 * @title Root Layout
 * @dev Main layout component with RoleProvider and Navbar
 */

import type { Metadata } from "next";
import { SessionProvider } from "next-auth/react";
import "./globals.css";
import { Web3Provider } from "@/contexts/Web3Context";
import { RoleProvider } from "@/contexts/RoleContext";
import { Navbar } from "@/components/Navbar";
import { AyudaProvider } from "@/components/AyudaAdmin";
import { leerAyudaAdmin } from "@/lib/ayuda";

export const metadata: Metadata = {
  title: "FideiToken - Plataforma de Tokens de Seguridad",
  description: "Gestiona distribuciones de tokens, cronogramas de desbloqueo y clases de inversión",
  language: "es",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="bg-background text-foreground">
        <SessionProvider>
          <Web3Provider>
            <RoleProvider>
              <AyudaProvider markdown={leerAyudaAdmin()}>
                <Navbar />
                <main>{children}</main>
              </AyudaProvider>
            </RoleProvider>
          </Web3Provider>
        </SessionProvider>
      </body>
    </html>
  );
}

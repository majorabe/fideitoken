/**
 * @title Root Layout
 * @dev Main layout component with RoleProvider and Navbar
 */

import type { Metadata } from "next";
import "./globals.css";
import { Web3Provider } from "@/contexts/Web3Context";
import { RoleProvider } from "@/contexts/RoleContext";
import { Navbar } from "@/components/Navbar";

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
        <Web3Provider>
          <RoleProvider>
            <Navbar />
            <main>{children}</main>
          </RoleProvider>
        </Web3Provider>
      </body>
    </html>
  );
}

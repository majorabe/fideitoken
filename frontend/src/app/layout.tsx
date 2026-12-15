/**
 * @title Root Layout
 * @dev Main layout component for the application
 */

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FideiToken - ERC-3643 Security Token",
  description: "Manage token distributions, vesting schedules, and investment classes",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-900 text-white">{children}</body>
    </html>
  );
}

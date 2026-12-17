"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => void signOut({ callbackUrl: "/" })}
      className="rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-700"
    >
      Cerrar sesión
    </button>
  );
}

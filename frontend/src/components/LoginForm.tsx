"use client";

import { FormEvent, useEffect, useState } from "react";
import { signIn } from "next-auth/react";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error")) {
      setError("Ese código no coincide o ya venció. Pedí otro.");
    }
  }, []);

  async function requestCode(event?: FormEvent) {
    event?.preventDefault();
    setBusy(true);
    setError(null);
    const result = await signIn("nodemailer", {
      email,
      redirect: false,
      callbackUrl: "/entrar",
    });
    setBusy(false);
    if (result?.error) {
      setError("No se pudo enviar el código. ¿Mailpit está en el puerto 1025?");
      return;
    }
    setSent(true);
  }

  function submitCode(event: FormEvent) {
    event.preventDefault();
    const clean = code.replace(/\s/g, "");
    if (!/^\d{6}$/.test(clean)) {
      setError("El código tiene 6 números.");
      return;
    }
    const url = new URL("/api/auth/callback/nodemailer", window.location.origin);
    url.searchParams.set("callbackUrl", `${window.location.origin}/entrar`);
    url.searchParams.set("email", email.trim().toLowerCase());
    url.searchParams.set("token", clean);
    window.location.assign(url.toString());
  }

  if (sent) {
    return (
      <form onSubmit={submitCode} className="card-clean space-y-4">
        <div>
          <h1 className="font-poppins text-base font-semibold leading-snug">
            Hemos enviado un código de 6 dígitos a {email}.
          </h1>
          <p className="mt-3 text-sm text-slate-600">Introduce tu código de acceso</p>
        </div>
        <label className="sr-only" htmlFor="code">
          Introduce tu código de acceso
        </label>
        <input
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="000000"
          className="w-full rounded-custom border border-slate-200 px-3 py-3 text-center font-mono text-2xl tracking-[0.4em]"
        />
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          className="rounded-full bg-primary-700 px-4 py-2 text-sm font-medium text-white"
        >
          Entrar
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void requestCode()}
          className="block text-sm text-primary-800 underline disabled:opacity-50"
        >
          {busy ? "Enviando…" : "Pedir otro código"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={requestCode} className="card-clean space-y-4">
      <div>
        <h1 className="font-poppins text-2xl font-bold">Entrar</h1>
        <p className="mt-1 text-sm text-slate-600">
          Te mandamos un código. Lo cargás en esta pantalla.
        </p>
      </div>
      <p className="text-xs text-slate-500">Los campos con * son obligatorios.</p>
      <label className="obligatorio block text-sm font-medium text-slate-700" htmlFor="email">
        Email
      </label>
      <input
        id="email"
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="vos@trex.com"
        className="w-full rounded-custom border border-slate-200 px-3 py-2"
      />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-primary-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {busy ? "Enviando…" : "Mandame el código"}
      </button>
    </form>
  );
}

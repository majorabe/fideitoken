/**
 * Portada: separa lo de la cartera conectada de lo que cambia el sistema,
 * y muestra qué puede hacer cada rol.
 */

"use client";

import Link from "next/link";
import { useWeb3 } from "@/hooks/useWeb3";
import { useRole } from "@/contexts/RoleContext";
import { formatBalance, shortAddress } from "@/utils/formatting";
import { WalletConnectButtons, WalletMark, walletLabel } from "@/components/WalletMark";
import {
  ROLE_BADGE_COLORS,
  ROLE_CAN,
  ROLE_LABELS,
  ROLE_OUTSIDE,
  ROLE_SUMMARY,
  UserPermissions,
  UserRole,
  ZONE_ACTIONS,
  ZoneAction,
} from "@/types/roles";

const ANVIL_ACCOUNTS: Record<string, string> = {
  "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266":
    "Cuenta 0 de Anvil. Desplegó los contratos: el contrato la trata como propietaria.",
  "0x70997970c51812dc3a010c7d01b50e0d17dc79c8":
    "Cuenta 1 de Anvil. Sigue como usuario hasta que la propietaria le asigne un rol.",
  "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc":
    "Cuenta 2 de Anvil. El contrato no le dio rol: entra como usuario.",
  "0x90f79bf6eb2c4f870365e785982e1f101e93b906":
    "Cuenta 3 de Anvil. El contrato no le dio rol: entra como usuario.",
};

const CONTRACT_LABELS: Record<string, string> = {
  accessControl: "AccessControl · de aquí sale el rol",
  mockUSDC: "USDC de prueba",
  distributionManager: "Distribuciones",
  vestingScheduleManager: "Vesting",
  investmentClassRegistry: "Clases de inversión",
};

const ROLE_ORDER: UserRole[] = [
  UserRole.USER,
  UserRole.DISTRIBUTION_MANAGER,
  UserRole.VESTING_MANAGER,
  UserRole.ADMIN,
  UserRole.OWNER,
];

export function Dashboard() {
  const { user, contracts } = useWeb3();
  const roleState = useRole();
  const anvilNote =
    user.address && user.chainId === 31337
      ? ANVIL_ACCOUNTS[user.address.toLowerCase()]
      : undefined;

  const accountActions = ZONE_ACTIONS.filter((action) => action.zone === "cuenta");
  const adminActions = ZONE_ACTIONS.filter((action) => action.zone === "admin");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-10">
          <h1 className="text-4xl md:text-5xl font-poppins font-bold mb-4 text-foreground">
            Bienvenido a{" "}
            <span className="bg-gradient-to-r from-primary-800 to-primary-600 bg-clip-text text-transparent">
              FideiToken
            </span>
          </h1>
          <p className="text-lg text-primary-500 font-dm-sans max-w-3xl">
            Primero ves lo de tu cartera. Después, lo que cambia datos de todos los inversores.
            El rol sale del contrato AccessControl.
          </p>
        </div>

        {user.isConnected ? (
          <section className="card-clean mb-8">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-primary-500 font-semibold mb-2">
                  Esta cartera
                </p>
                {roleState.isLoading ? (
                  <p className="font-poppins font-bold text-xl">Leyendo el rol en el contrato…</p>
                ) : roleState.error ? (
                  <p className="font-poppins font-bold text-xl text-red-700">
                    No se pudo leer el rol
                  </p>
                ) : (
                  <div className="flex items-center gap-3 mb-2">
                    <span
                      className={`px-3 py-1 rounded-custom text-sm font-semibold ${ROLE_BADGE_COLORS[roleState.role]}`}
                    >
                      {ROLE_LABELS[roleState.role]}
                    </span>
                  </div>
                )}
                {!roleState.isLoading && !roleState.error && (
                  <p className="text-primary-700 max-w-2xl">{ROLE_SUMMARY[roleState.role]}</p>
                )}
                {roleState.error && (
                  <p className="text-sm text-red-700 mt-2">{roleState.error}</p>
                )}
              </div>
              <div className="text-sm space-y-1 md:text-right">
                <p className="text-xs text-primary-600 font-semibold">
                  {walletLabel(user.walletKind, user.walletName)}
                </p>
                <p className="inline-flex items-center gap-1.5 font-mono font-semibold md:justify-end">
                  <WalletMark kind={user.walletKind} />
                  {shortAddress(user.address)}
                </p>
                <p className="text-primary-600">{formatBalance(user.balance)} ETH</p>
                <p className="text-primary-600">
                  {user.chainId === 31337 ? "Anvil local · 31337" : `Cadena ${user.chainId}`}
                </p>
              </div>
            </div>
            {anvilNote && (
              <p className="mt-4 text-sm text-primary-700 bg-primary-50 rounded-custom px-4 py-3">
                {anvilNote}
                {user.address?.toLowerCase() !==
                  "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266" &&
                  " Para ver a la propietaria, cambiá en la cartera a la cuenta 0 (0xf39F…2266)."}
              </p>
            )}
          </section>
        ) : (
          <div className="card-clean text-center py-12 mb-8">
            <h2 className="text-2xl font-poppins font-bold mb-3">Conectá la cartera</h2>
            <p className="text-primary-500 mb-6 max-w-xl mx-auto">
              Al conectar, esta pantalla marca tu rol y separa las acciones de tu cuenta de las
              de administración. Abajo están los cinco roles, aunque todavía no haya cartera.
            </p>
            <div className="flex justify-center">
              <WalletConnectButtons />
            </div>
          </div>
        )}

        {user.isConnected && !roleState.isLoading && !roleState.error && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
            <ActionColumn
              title="De tu cuenta"
              subtitle="Consultás y reclamás lo de esta cartera. No modifica reglas ni crea emisiones."
              actions={accountActions}
              permissions={roleState.permissions}
            />
            <ActionColumn
              title="De administración"
              subtitle="Estas acciones cambian datos que ven todos los inversores."
              actions={adminActions}
              permissions={roleState.permissions}
            />
          </div>
        )}

        <section className="mb-10">
          <h2 className="text-2xl font-poppins font-bold mb-2">Los cinco roles</h2>
          <p className="text-primary-500 mb-6">
            El resaltado es el de la cartera conectada. El contrato devuelve un solo rol principal.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {ROLE_ORDER.map((role) => {
              const current = user.isConnected && !roleState.isLoading && roleState.role === role;
              return (
                <article
                  key={role}
                  className={`card-clean ${current ? "border-primary-600 ring-2 ring-primary-200" : ""}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className={`px-3 py-1 rounded-custom text-sm font-semibold ${ROLE_BADGE_COLORS[role]}`}>
                      {ROLE_LABELS[role]}
                    </span>
                    {current && (
                      <span className="text-xs font-semibold text-primary-700">Tu rol</span>
                    )}
                  </div>
                  <p className="text-sm text-primary-700 mb-4">{ROLE_SUMMARY[role]}</p>
                  <p className="text-xs uppercase tracking-wide text-primary-500 font-semibold mb-2">
                    Puede
                  </p>
                  <ul className="text-sm space-y-1 mb-4">
                    {ROLE_CAN[role].map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  {ROLE_OUTSIDE[role].length > 0 && (
                    <>
                      <p className="text-xs uppercase tracking-wide text-primary-500 font-semibold mb-2">
                        Queda fuera
                      </p>
                      <ul className="text-sm text-primary-600 space-y-1">
                        {ROLE_OUTSIDE[role].map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {contracts && (
          <section className="mb-10">
            <h2 className="text-2xl font-poppins font-bold mb-2">Contratos de la red</h2>
            <p className="text-primary-500 mb-6">
              Las mismas direcciones para todos los roles. No son datos de una cartera ni un permiso.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(contracts).map(([name, address]) => (
                <div key={name} className="card-clean">
                  <p className="text-xs uppercase text-primary-600 font-semibold mb-2 font-poppins">
                    {CONTRACT_LABELS[name] ?? name}
                  </p>
                  <p className="font-mono text-sm text-primary-800" title={address ?? undefined}>{shortAddress(address)}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <footer className="bg-white border-t border-secondary py-8">
        <div className="max-w-7xl mx-auto px-6 text-center text-sm text-primary-500">
          <p>FideiToken · roles leídos de AccessControl en la red conectada</p>
        </div>
      </footer>
    </div>
  );
}

function ActionColumn({
  title,
  subtitle,
  actions,
  permissions,
}: {
  title: string;
  subtitle: string;
  actions: ZoneAction[];
  permissions: UserPermissions;
}) {
  return (
    <section className="card-clean h-full">
      <h2 className="text-xl font-poppins font-bold mb-1">{title}</h2>
      <p className="text-sm text-primary-500 mb-5">{subtitle}</p>
      <div className="space-y-3">
        {actions.map((action) => {
          const open = Boolean(permissions[action.permission]);
          if (open) {
            return (
              <Link key={action.href} href={action.href} className="block">
                <div className="rounded-custom border border-primary-200 px-4 py-3 hover:border-primary-500 transition-colors">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-poppins font-semibold">{action.title}</p>
                    <span className="text-xs font-semibold text-green-700 bg-green-50 px-2 py-1 rounded-custom">
                      Abierta
                    </span>
                  </div>
                  <p className="text-sm text-primary-600 mt-1">{action.detail}</p>
                </div>
              </Link>
            );
          }

          return (
            <div
              key={action.href}
              className="rounded-custom border border-dashed border-primary-200 px-4 py-3 bg-primary-50/40"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-poppins font-semibold text-primary-700">{action.title}</p>
                <span className="text-xs font-semibold text-primary-600 bg-white px-2 py-1 rounded-custom">
                  Cerrada
                </span>
              </div>
              <p className="text-sm text-primary-600 mt-1">{action.detail}</p>
              <p className="text-xs text-primary-500 mt-2">La abre: {action.openedBy}.</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

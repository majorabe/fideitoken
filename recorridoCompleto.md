# FideiToken: recorrido completo de la plataforma

Dec 17, 2026 · @Majo

## Resumen y punto de partida

La plataforma pasa de “conectá MetaMask y mirá qué rol tenés” a “entrá con tu email y la plataforma te lleva a tu panel”: un inversor recorre login, wallet, KYC, claim, alta en el registro y recibe tokens; el admin y la propietaria operan desde sus propios paneles. Todo sigue corriendo en Anvil (31337) con los contratos que ya tenés.

Hoy `localhost:3000` muestra una sola home para cualquier cartera conectada con MetaMask:

- Arriba, la cartera conectada (por ejemplo la cuenta 3 de Anvil), su saldo y el rol que lee del contrato AccessControl: Usuario, Administrador o Propietaria.
- Dos columnas: **De tu cuenta** (Identidad, Distribuciones, desbloqueo, clases) y **De administración** (Aprobar KYC y el resto), con cada tarjeta marcada Abierta o Cerrada según el rol.
- El cambio de rol se hace cambiando de cuenta en MetaMask (cuenta 0 = propietaria).

Lo que cambia con este recorrido:

1. Se agrega una pantalla de **login por email** antes de todo. El email decide qué interfaz ves; el rol on-chain decide qué podés firmar.

**Etapa 1, decisión vigente (17 dic 2026).** El login de la prueba no usa Privy ni un código impreso en consola. Usa Auth.js (provider de email) y SMTP de Mailpit (`EMAIL_SERVER=smtp://localhost:1025`, `EMAIL_FROM=no-reply@fideitoken.local`, bandeja en http://localhost:2819). El correo trae un código de 6 números y se carga en la misma pantalla: no abre otra pestaña. `ADMIN_EMAILS=majo@trex.com` entra como ADMIN y va a `/admin`. Cualquier otro email es INVERSOR y va a `/cuenta`. Al inversor el servidor le crea una wallet de prueba, guarda la clave cifrada en la base (solo desarrollo) y le manda 1 ETH desde Anvil. La admin no usa esa wallet: firma con MetaMask en la cuenta 1 de Anvil, que tiene que tener rol de agente o admin en el contrato. La fase que sigue al login es la verificación del inversor: en `/cuenta` carga nombre, documento, país, origen de fondos y el nombre de un archivo. Eso queda Pendiente en la base local y la admin lo Aprueba o Rechaza en `/admin/kyc`. Al aprobar, la plataforma crea la identidad y firma el claim; el inversor confirma el sello desde `/cuenta` y el registro lo marca Habilitado. Los datos personales no van a la cadena. Privy y el panel de propietaria quedan para las etapas siguientes. La clave en la base no es el diseño de producción: en producción la clave sigue siendo del inversor.
2. El inversor común no necesita MetaMask: recibe una **wallet embebida** no custodial al entrar. MetaMask queda como opción “Ya tengo wallet”.
3. La home única se separa en **tres paneles**: Inversor, Administración y Propietaria. Las tarjetas Cerradas dejan de mostrarse a quien no las puede usar.
4. El KYC se completa en la web y la plataforma firma el claim como Trusted Issuer, siguiendo el orden T-REX: ONCHAINID, claim, Identity Registry, token con compliance, transferencias y distribuciones, y recovery por agente.

## Login y wallet: Magic, Privy o Web3Auth

Recomendación: **Privy** para la prueba, con la wallet detrás de una capa propia (wagmi) para poder cambiar de proveedor sin tocar pantallas. Magic sirve y es el que mejor documenta el uso con un nodo local, pero su negocio de wallets está en venta a Payward (Kraken) desde julio de 2026, y eso agrega incertidumbre para un producto que va a regulación.

La idea de Magic es correcta: el inversor entra con su email y no guarda ninguna clave. Los tres proveedores hacen lo mismo (wallet no custodial atada al email, con exportación de clave), así que la elección es por integración y riesgo, no por concepto. Privy y Web3Auth mandan un código de 6 dígitos al email en vez de un link; para el usuario es equivalente.

|  | Privy | Magic | Web3Auth (MetaMask Embedded Wallets) |
| --- | --- | --- | --- |
| Login | Email con código, Google, wallet externa | Email con link o código, social | Email, social, MPC con factores de recuperación |
| Anvil 31337 / RPC propio | Sí, cadena custom con `defineChain` (id 31337, `http://127.0.0.1:8545`) en `supportedChains` ([docs](https://docs.privy.io/basics/react/advanced/configuring-evm-networks)) | Sí, documentado: `network: { rpcUrl, chainId }` apuntando a 127.0.0.1; hay que permitir la URL en la CSP del dashboard ([docs](https://docs.magic.link/embedded-wallets/blockchains/ethereum/javascript)) | Cadena custom por dashboard o en código; la doc no confirma localhost ([docs](https://docs.metamask.io/embedded-wallets/dashboard/advanced/custom-chains.md)) |
| Exportar clave | Sí, el usuario la exporta desde un modal ([docs](https://docs.privy.io/wallets/wallets/export)) | Sí, `magic.user.revealEVMPrivateKey()` ([docs](https://docs.magic.link/embedded-wallets/wallets/features/key-export.md)) | Sí, configurable en el dashboard |
| MetaMask como alternativa | Integrado en el mismo modal | Aparte (wagmi) | Integrado |
| Costo | Gratis hasta 499 usuarios activos/mes; después USD 299/mes ([fuente](https://markaicode.com/pricing/privy-pricing/)) | Gratis hasta 1.000 wallets activas/mes; después USD 99/mes ([fuente](https://markaicode.com/pricing/magic-link-pricing/)) | Gratis hasta 1.000 wallets (plan personal); después USD 69/mes ([fuente](https://markaicode.com/pricing/metamask-embedded-wallets-pricing/)) |
| Dueño y riesgo | Stripe (desde 2025) | Venta del negocio de wallets a Payward (Kraken) anunciada en julio de 2026, sin cierre confirmado | Consensys (desde 2025) |

Tres reglas valen con cualquier proveedor:

- **El email solo elige la interfaz.** El permiso real lo da el rol on-chain. Si el email dice “admin” pero la wallet no tiene el rol, el panel se muestra en modo lectura con un aviso.
- **Gas en Anvil.** La wallet embebida nace con 0 ETH. Al crearla, el backend le manda 1 ETH desde una cuenta de Anvil (en producción sería un paymaster o gas patrocinado).
- **Los admins y la propietaria usan su propia wallet** (MetaMask con las cuentas 0, 1 y 2 de Anvil). No conviene que una wallet embebida tenga roles de agente u owner.

Para probar sin depender de nada externo, la etapa 1 del plan incluye un modo “dev” que simula la wallet embebida con una clave generada en el navegador. Sirve para avanzar hoy y se reemplaza por Privy en la etapa 2.

## Roles e interfaces por email

Hay tres perfiles humanos y un actor de sistema. El perfil sale de una tabla off-chain `email → perfil`; el rol on-chain de la wallet confirma si puede firmar.

| Perfil | Quién entra (prueba) | Wallet | Rol on-chain | Panel |
| --- | --- | --- | --- | --- |
| Inversor | Cualquier email que no esté en la lista de staff | Embebida (Privy) o MetaMask | Ninguno; necesita identidad verificada en el Identity Registry | `/inversor` |
| Administrador / agente | Emails en `STAFF_ADMINS` | MetaMask, cuenta 1 de Anvil | `AGENT_ROLE` en token e Identity Registry | `/admin` |
| Propietaria (fiduciaria) | Email en `OWNER_EMAIL` | MetaMask, cuenta 0 de Anvil | Owner / `DEFAULT_ADMIN_ROLE` | `/propietaria` |
| Plataforma (backend) | No entra: corre en las rutas API de Next.js | Clave de servidor, cuenta 2 de Anvil | Trusted Issuer del claim KYC en el `ClaimTopicsRegistry` / `TrustedIssuersRegistry` | Sin panel; se ve en los logs del admin |

Reglas de acceso:

- El middleware de Next.js lee la sesión y redirige: inversor a `/inversor`, admin a `/admin`, propietaria a `/propietaria`. Un inversor que escribe `/admin` vuelve a su panel.
- Al cargar cada panel staff se llama `hasRole(rol, wallet)`. Si da falso, el panel queda en solo lectura con el aviso “Tu email es de administración pero esta wallet no tiene el rol”, como hoy hace la home con la cuenta 3.
- La propietaria ve también el panel de admin (pestaña), porque su rol incluye las acciones de agente.

## Pantallas por rol

Son 14 pantallas: 2 comunes, 6 del inversor, 4 de administración y 2 de la propietaria. La home actual se reparte entre ellas; sus tarjetas “De tu cuenta” pasan al panel inversor y las “De administración” al panel admin.

### Comunes

| Ruta | Pantalla | Qué muestra |
| --- | --- | --- |
| `/` | Login | Campo email, botón “Entrar” (código o link al email) y enlace “Ya tengo wallet” para MetaMask. Badge de red Anvil arriba, como hoy. |
| `/cuenta` | Mi cuenta | Email, wallet, saldo ETH, perfil y rol on-chain, botón “Exportar clave” (solo wallet embebida) y “Salir”. |

### Inversor (`/inversor`)

| Ruta | Pantalla | Qué muestra |
| --- | --- | --- |
| `/inversor` | Inicio | Barra de estado del onboarding: Wallet → KYC → Identidad on-chain → Habilitado. Saldo de tokens por emisión. |
| `/inversor/kyc` | Verificación | Formulario: nombre, documento, país, declaración de origen de fondos, archivo del DNI (simulado). Estado: Pendiente / Aprobado / Rechazado. |
| `/inversor/identidad` | Mi identidad | Dirección de su ONCHAINID, claims que tiene (tópico KYC, emisor, fecha) y si está en el Identity Registry. |
| `/inversor/emisiones` | Emisiones | Lista de fideicomisos tokenizados; en cada uno, “Suscribir” si está habilitado. |
| `/inversor/cartera` | Mi cartera | Tokens por emisión, botón “Transferir” (con chequeo previo de compliance) e historial. |
| `/inversor/distribuciones` | Distribuciones | Distribuciones pendientes y cobradas; botón “Reclamar”. |

### Administración (`/admin`)

| Ruta | Pantalla | Qué muestra |
| --- | --- | --- |
| `/admin/kyc` | Cola de KYC | Solicitudes pendientes con los datos cargados. Botones Aprobar / Rechazar. Aprobar dispara la emisión del claim y el alta en el registro. |
| `/admin/inversores` | Inversores | Tabla: email, wallet, ONCHAINID, país, estado, saldo. Acciones: congelar, descongelar, recovery. |
| `/admin/operaciones` | Operaciones | Mint a un inversor, distribución (monto y token de pago), pausa del token. |
| `/admin/recovery` | Recovery | Wallet perdida → wallet nueva del mismo inversor; muestra el resultado de `recoveryAddress`. |

### Propietaria (`/propietaria`)

| Ruta | Pantalla | Qué muestra |
| --- | --- | --- |
| `/propietaria/emisiones` | Emisiones | Crear emisión: nombre, símbolo, reglas de compliance (máx. inversores, países permitidos, tope por inversor). Despliega el token por la factory. |
| `/propietaria/roles` | Roles y emisores | Otorgar o quitar `AGENT_ROLE`, alta del Trusted Issuer (la plataforma) y de los tópicos de claim requeridos. |

## Recorrido paso a paso

El recorrido tiene 9 pasos: los 6 primeros habilitan al inversor y los 3 últimos lo hacen operar. El inversor puede recibir tokens recién en el paso 6, cuando `IdentityRegistry.isVerified(wallet)` devuelve true; antes de eso cualquier mint o transferencia hacia su wallet la rechaza el token.

*Diagram: El inversor queda habilitado cuando el Identity Registry lo verifica (recorrido del inversor · 9 pasos, 4 actores)*

La plataforma nunca toca fondos del inversor: firma el claim y crea la identidad, pero el claim lo confirma la wallet del inversor y los movimientos de tokens los firma el agente o el propio inversor.

| Paso | Quién | Pantalla | Off-chain (base y API) | On-chain (Anvil) |
| --- | --- | --- | --- | --- |
| 0. Preparación | Propietaria | `/propietaria/emisiones`, `/propietaria/roles` | Alta de emails de staff en `.env.local` | Despliegue T-REX; tópico KYC = 1; la plataforma como Trusted Issuer; `AGENT_ROLE` a la cuenta 1 |
| 1. Login | Inversor | `/` | Verifica el email, crea `User` con perfil INVERSOR y sesión | Nada |
| 2. Wallet | Plataforma | automático | Guarda `walletAddress` | Envío de 1 ETH de gas desde la cuenta 2 |
| 3. KYC | Inversor | `/inversor/kyc` | Guarda datos y archivo; estado PENDIENTE | Nada: los datos personales nunca van a la cadena |
| 4. Aprobación | Admin | `/admin/kyc` | Estado APROBADO; arma el claim con `data = hash(KYC)` y lo firma con la clave del ClaimIssuer | `IdFactory.createIdentity(wallet, salt)` crea el ONCHAINID; la plataforma queda como segunda management key |
| 5. Claim | Inversor | `/inversor/identidad` | Muestra el claim firmado listo para confirmar | `identity.addClaim(1, scheme, issuer, firma, data, uri)` firmado por la wallet del inversor |
| 6. Registro | Admin | `/admin/inversores` | Marca al inversor como Habilitado | `IdentityRegistry.registerIdentity(wallet, identity, país)`; desde acá `isVerified` = true |
| 7. Mint | Admin | `/admin/operaciones` | Registra la suscripción | `token.mint(wallet, cantidad)`; el token verifica identidad y compliance |
| 8. Operar | Inversor | `/inversor/cartera`, `/inversor/distribuciones` | Prechequeo con `canTransfer` para mostrar el motivo antes de firmar | `token.transfer(...)` o `Distributor.claim(id)` |
| 9. Recovery | Admin + plataforma | `/admin/recovery` | El inversor entra con el mismo email y recibe wallet nueva; el admin la vincula | `identity.addKey(nueva, 1, 1)` por la plataforma; `token.recoveryAddress(vieja, nueva, identity)` por el agente |

Controles que el admin puede usar en cualquier momento: `setAddressFrozen` (congelar una wallet), `pause` (frenar el token) y `deleteIdentity` (sacar a alguien del registro).

## Plan de implementación por etapas

Son 9 etapas, cada una deja algo que se puede mostrar en `localhost:3000`. Pegá un prompt por vez en tu Claude terminal, desde la raíz del proyecto, y probá antes de pasar al siguiente. Los prompts piden a Claude que primero mire tu código, porque yo no lo vi.

| Etapa | Resultado visible | Depende de |
| --- | --- | --- |
| 0. Inventario | Un `docs/estado-trex.md` con qué contratos y pantallas ya existen | Nada |
| 1. Login y perfiles | Pantalla de login, tres paneles, redirección por email | 0 |
| 2. Wallet embebida | Inversor entra solo con email y tiene wallet con ETH | 1 |
| 3. Suite T-REX en Anvil | Un comando despliega todo y deja roles cargados | 0 |
| 4. KYC, claim e identidad | Inversor pasa de “Pendiente” a “Habilitado” | 2, 3 |
| 5. Token y compliance | Mint y transferencias que se rechazan si no cumplen | 4 |
| 6. Distribuciones | El admin distribuye y el inversor reclama | 5 |
| 7. Recovery y controles | Wallet perdida recuperada; congelar y pausar | 5 |
| 8. Panel propietaria y demo guiada | Crear emisión, gestionar roles, guión de demo | 1 a 7 |

### Etapa 0. Inventario

```
Analizá este proyecto (Next.js + contratos en Anvil 31337) y escribí docs/estado-trex.md. Quiero tres listas: 1) contratos que existen hoy, con sus roles AccessControl y funciones principales; 2) qué piezas del estándar ERC-3643 / T-REX ya están y cuáles faltan: ONCHAINID (Identity + IdFactory + ClaimIssuer), ClaimTopicsRegistry, TrustedIssuersRegistry, IdentityRegistry + IdentityRegistryStorage, ModularCompliance con módulos, Token T-REX con recoveryAddress/freeze/pause; 3) pantallas y rutas actuales de la app y qué contrato usa cada tarjeta de la home (Identidad, Distribuciones, Aprobar KYC, etc.). Indicá también la librería web3 que usamos (ethers, viem, wagmi) y cómo se despliega hoy (script, Foundry, Hardhat). No cambies código en esta etapa.
```

### Etapa 1. Login por magic link y wallet de prueba

```
Agregá login por magic link propio con Auth.js (Email provider) usando SMTP de Mailpit (host localhost, puerto 1025, sin auth). Variables: EMAIL_SERVER=smtp://localhost:1025, EMAIL_FROM=no-reply@fideitoken.local, ADMIN_EMAILS=majo@trex.com.
- Al loguearse, si el email está en ADMIN_EMAILS el perfil es ADMIN; si no, INVERSOR. Redirigí a /admin o /cuenta.
- Para el inversor, generá en el servidor una wallet de prueba por usuario (guardar clave cifrada en la base, SOLO dev) y fondeala con 1 ETH desde Anvil.
- La admin sigue firmando on-chain con MetaMask (cuenta 1 de Anvil); verificá que esa wallet tenga el rol Agent/Admin en el contrato.
Probá: pedir el código para majo@trex.com, leerlo en http://localhost:2819 y cargarlo en la misma pantalla, entrar a /admin. Repetí con inversor@trex.com y entrar a /cuenta.
```

### Etapa 2. Wallet embebida con Privy y MetaMask como alternativa

```
Integrá Privy (@privy-io/react-auth y @privy-io/wagmi) para el login del inversor, reemplazando el modo dev cuando NEXT_PUBLIC_PRIVY_APP_ID esté definido (mantené el modo dev como fallback).
- Cadena: definí anvil con viem defineChain (id 31337, rpc http://127.0.0.1:8545) y pasala como defaultChain y única supportedChains.
- loginMethods: ['email', 'wallet']. Para email, createOnLogin: 'users-without-wallets' (wallet embebida). 'wallet' es la opción "Ya tengo wallet" con MetaMask.
- En el servidor verificá el access token de Privy (@privy-io/server-auth) y creá/actualizá el User con email y walletAddress.
- Fondeo de gas: ruta POST /api/faucet que, si la wallet tiene menos de 0.1 ETH, le manda 1 ETH desde la cuenta 2 de Anvil (clave en PLATFORM_PRIVATE_KEY en .env.local, nunca en el cliente). Llamala automáticamente después del primer login.
- En /cuenta, botón "Exportar clave" con exportWallet de Privy, visible solo si la wallet es embebida.
- Los perfiles ADMIN y PROPIETARIA siguen usando MetaMask (cuentas 1 y 0 de Anvil): si entran por email, pediles conectar MetaMask.
Toda la lógica de wallet detrás de wagmi, para poder cambiar de proveedor sin tocar pantallas. Decime qué tengo que configurar en el dashboard de Privy (allowed origins con localhost:3000).
```

### Etapa 3. Suite T-REX desplegada en Anvil

```
Creá un script de despliegue único (Foundry o Hardhat, el que ya usemos) que levante en Anvil la suite T-REX completa usando los paquetes oficiales @tokenysolutions/t-rex y @onchain-id/solidity (no reescribas los contratos). Orden: IdFactory de ONCHAINID; ClaimIssuer de la plataforma (management key = cuenta 2); ClaimTopicsRegistry con el tópico KYC = 1; TrustedIssuersRegistry con el ClaimIssuer como emisor confiable del tópico 1; IdentityRegistryStorage + IdentityRegistry; ModularCompliance; Token T-REX "FideiToken Serie A" (FTA, 0 decimales) enlazado a IR y compliance. Roles: cuenta 0 = owner de todo; cuenta 1 = agent en Token e IdentityRegistry; cuenta 2 = plataforma (emisor de claims y además management key en cada ONCHAINID nuevo, para recovery). Guardá las direcciones en un JSON que la app lea (por ej. src/config/deployments.31337.json). Agregá npm run chain (anvil) y npm run deploy:local. Si alguno de los contratos actuales cumple la misma función, decime si conviene reemplazarlo o adaptarlo antes de borrar nada.
```

### Etapa 4. KYC, claim firmado por la plataforma e Identity Registry

```
Implementá el onboarding del inversor siguiendo T-REX:
1) /inversor/kyc: formulario (nombre, documento, país ISO 3166 numérico, origen de fondos, archivo simulado). Guardalo en la tabla Kyc { userId, datos, estado PENDIENTE|APROBADO|RECHAZADO, motivo }.
2) /admin/kyc: cola con Aprobar/Rechazar. Al aprobar, la ruta API del servidor (con PLATFORM_PRIVATE_KEY): a) si el inversor no tiene ONCHAINID, lo crea con IdFactory.createIdentity(wallet, salt) y agrega la cuenta 2 como management key; b) arma el claim tópico 1 (data = hash de los datos KYC, nunca datos personales on-chain) y lo firma como el ClaimIssuer: firma sobre keccak256(abi.encode(identity, topic, data)).
3) El inversor ve en /inversor/identidad "Confirmar claim" y firma addClaim en su ONCHAINID con su wallet (como hoy dice la tarjeta "el claim lo confirma su cartera").
4) El admin (cuenta 1) llama IdentityRegistry.registerIdentity(wallet, identity, país). Desde la UI del admin, un botón "Registrar" que se habilita cuando el claim ya está.
5) La barra de estado del inversor lee isVerified(wallet) para marcar "Habilitado".
Mostrá en cada paso qué tx se envió (hash y quién firmó). Probalo de punta a punta con una cuenta nueva y mostrame el resultado.
```

### Etapa 5. Token, compliance y transferencias

```
Agregá los módulos de compliance oficiales de T-REX al ModularCompliance: CountryAllowModule (Argentina 32 y los países que te diga), MaxBalanceModule y un tope de inversores (MaxHoldersModule o el equivalente del paquete). En /admin/operaciones: mint a un inversor verificado. En /inversor/cartera: transferir a otra wallet; antes de enviar, llamá en lectura a identityRegistry.isVerified(destino) y compliance.canTransfer(from, to, amount) y mostrá el motivo si falla, sin enviar la tx. Agregá historial de transferencias leyendo los eventos Transfer. Probá tres casos: destino verificado (pasa), destino sin KYC (falla), destino de país no permitido (falla).
Desplegá el token desde "Nuevo fideicomiso" (TREX Factory) y asociá token, compliance y transferencias a /admin/fideicomisos/[id].
```

### Etapa 6. Distribuciones

```
Creá (o adaptá el que ya existe) un contrato Distributor: el agente deposita un token de pago (MockUSDC ERC-20 desplegado en el script) y crea una distribución con snapshot de saldos del token T-REX en ese bloque; cada inversor verificado reclama su parte proporcional con claim(distributionId). En /admin/operaciones: crear distribución (monto). En /inversor/distribuciones: pendientes, cobradas y botón Reclamar. Agregá tests de Foundry para el reparto proporcional y para que un inversor no reclame dos veces.
```

### Etapa 7. Recovery, congelamiento y pausa

```
Implementá en /admin/recovery el flujo de wallet perdida: el inversor entra con su mismo email y obtiene una wallet nueva; el admin lo busca por email, ve wallet vieja y nueva; la plataforma (cuenta 2, management key) agrega la wallet nueva como management key en el ONCHAINID; luego el agente llama token.recoveryAddress(vieja, nueva, onchainId), que mueve saldo y actualiza el registro. Actualizá el User en la base. En /admin/inversores agregá Congelar/Descongelar (setAddressFrozen) y en /admin/operaciones Pausar/Reanudar el token. Mostrá un test de punta a punta del recovery.
```

### Etapa 8. Panel propietaria y demo guiada

```
Completá /propietaria: 1) Emisiones: formulario para crear una nueva serie (nombre, símbolo, países permitidos, tope por inversor, máx. inversores) usando la TREXFactory oficial (deployTREXSuite) para reutilizar el IdentityRegistry común; listá las emisiones creadas. 2) Roles: otorgar/quitar agent a una dirección, ver Trusted Issuers y tópicos requeridos. Después escribí docs/demo.md con el guion de demo en orden (login propietaria → crear emisión → login inversor → KYC → admin aprueba → claim → registro → mint → transferencia rechazada y aprobada → distribución → recovery) y un script npm run seed:demo que deje dos inversores de ejemplo listos para mostrar.
```

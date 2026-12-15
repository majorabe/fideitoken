# FideiToken: guía ERC-3643 y prueba de concepto completa

Dec 14, 2026 · @Majo

## Resumen

FideiToken es una prueba de concepto que tokeniza los certificados de participación de un fideicomiso con ERC-3643 sobre Polygon Amoy, usando la implementación de referencia T-REX sin reescribirla. La idea es mostrar que sabés armar y operar el sistema completo: identidades, claims, compliance, roles de agente y acciones de recupero, con tests y una pantalla que muestre por qué una transferencia pasa o se bloquea.

ERC-3643 (también llamado T-REX, *Token for Regulated EXchanges*) es un estándar de token "permisionado": es un ERC-20 compatible, pero cada `transfer` consulta dos cosas antes de mover saldo.

1. **¿El receptor es elegible?** Lo responde el Identity Registry, mirando si la wallet tiene una identidad on-chain (ONCHAINID) con los claims exigidos (por ejemplo KYC aprobado e inversor calificado), firmados por un emisor de claims de confianza.
2. **¿La operación cumple las reglas de la oferta?** Lo responde el contrato Modular Compliance, que suma módulos como tope de inversores, restricción por país o límite de tenencia.

Si alguna de las dos dice que no, la transferencia revierte. Eso es lo que diferencia a un security token de un ERC-20 común, y es lo que te van a preguntar.

**Nombre sugerido:** FideiToken (símbolo `FDT`). Alternativas: Patrimonia, T-REX Fiduciario.

**Versiones de referencia hoy (verificadas en npm):** `@erc3643org/erc-3643` 4.1.3, `@tokenysolutions/t-rex` 4.1.6 y `@onchain-id/solidity` 2.2.1. Ambos paquetes de T-REX son el mismo código; el primero lo publica la ERC3643 Association y el segundo Tokeny, la empresa que lo creó.

## Componentes de ERC-3643

Un token T-REX no es un contrato sino una suite de siete contratos que se despliegan juntos y se apuntan entre sí. El token delega la pregunta "¿quién puede tener esto?" al Identity Registry y la pregunta "¿esta operación es válida?" al Compliance.

| Contrato | Qué resuelve | Funciones clave | Quién lo opera |
| --- | --- | --- | --- |
| **Token** (`Token.sol`) | El saldo de cada inversor. ERC-20 con controles extra | `transfer`, `mint`, `burn`, `pause`, `setAddressFrozen`, `freezePartialTokens`, `forcedTransfer`, `recoveryAddress`, `batch*` | Owner (configura) y Agents (operan) |
| **Identity Registry** | Vincula cada wallet con su ONCHAINID y su país, y responde `isVerified(wallet)` | `registerIdentity`, `deleteIdentity`, `updateCountry`, `isVerified` | Agents del registro (el fiduciario o el agente de KYC) |
| **Identity Registry Storage** | Guarda los datos del registro aparte, para que varios tokens compartan la misma base de inversores verificados | `addIdentityToStorage`, `bindIdentityRegistry` | Solo los Identity Registry vinculados |
| **Claim Topics Registry** | La lista de claims que exige este token (ej. topic 1 = KYC, topic 7 = inversor calificado) | `addClaimTopic`, `removeClaimTopic`, `getClaimTopics` | Owner |
| **Trusted Issuers Registry** | Quién puede firmar esos claims y para qué topics | `addTrustedIssuer`, `updateIssuerClaimTopics` | Owner |
| **Modular Compliance** | Las reglas de la oferta, enchufables como módulos | `addModule`, `callModuleFunction`, `canTransfer`, `transferred`, `created`, `destroyed` | Owner; solo el Token llama los hooks |
| **ONCHAINID** (uno por inversor y uno por emisor) | La identidad on-chain: claves (ERC-734) y claims (ERC-735) | `addKey`, `addClaim`, `getClaim`, `isClaimValid` | El propio inversor y sus claim issuers |

### ONCHAINID, ERC-734 y ERC-735

Cada inversor tiene un contrato de identidad propio, separado de su wallet. **ERC-734** define las claves que lo controlan, con propósitos: 1 = management, 2 = action, 3 = claim signer. **ERC-735** define los claims: un dato firmado por un emisor (por ejemplo "este sujeto pasó KYC") con `topic`, `scheme`, `issuer`, `signature`, `data` y `uri`.

El dato sensible (DNI, CUIT, legajo) nunca va on-chain. Solo va el hash o una referencia, y la firma del emisor. Si el inversor pierde su wallet, la identidad sigue intacta y el agente puede recuperar sus tokens hacia una wallet nueva vinculada a la misma identidad.

El **Claim Issuer** es otro ONCHAINID (de una entidad de KYC, o del propio fiduciario) que tiene una clave de propósito 3 y puede revocar claims con `revokeClaim`. La verificación `isVerified` recorre, para cada topic exigido, los claims del inversor y llama `isClaimValid` en el issuer de confianza.

### Modular Compliance y módulos comunes

El compliance llama a cada módulo en `moduleCheck` antes de la transferencia y en `moduleTransferAction` / `moduleMintAction` / `moduleBurnAction` después, para que el módulo actualice su estado (contadores, saldos acumulados). Los módulos que trae la implementación de referencia son:

| Módulo | Regla | Ejemplo en un fideicomiso |
| --- | --- | --- |
| `CountryAllowModule` / `CountryRestrictModule` | Solo ciertos países (código ISO 3166 numérico) o todos menos algunos | Solo residentes en Argentina (032) |
| `MaxBalanceModule` | Tenencia máxima por identidad | Ningún inversor arriba del 10% |
| `SupplyLimitModule` | Emisión total máxima | Tope del monto de la serie |
| `TransferRestrictModule` | Solo wallets en una lista blanca adicional | Periodo de lock con transferencias solo a la contraparte |
| `TimeTransfersLimitsModule` | Monto máximo por ventana de tiempo | Limitar retiros masivos |
| `ExchangeMonthlyLimitsModule` | Tope mensual hacia un exchange | Control de liquidez secundaria |
| `TransferFeesModule` | Comisión por transferencia hacia un colector | Fee de administración |
| `ConditionalTransferModule` | Transferencias que un agente aprueba antes | Cesión que requiere aprobación del fiduciario |
| `TimeExchangeLimitsModule`, `TokenListingRestrictionsModule` y otros | Variantes de límites y listados | Según la versión del repo |

El conteo de inversores ("máximo N tenedores") no existe como módulo estándar en todas las versiones. Es un buen módulo propio para la PoC: `MaxHoldersModule`, que hereda de `AbstractModule`.

### Roles

- **Owner**: configura la suite (registros, compliance, módulos, agentes). En el fideicomiso, el fiduciario a través de una multisig.
- **Agent**: opera. Puede mintear, quemar, congelar, forzar transferencias, recuperar wallets y pausar. Desde la v4 existen permisos granulares por agente (`AgentRole` con roles separados para supply, freeze, transfer, recovery y compliance), útil para separar funciones del fiduciario y del agente de registro. Confirmá el nombre exacto de cada rol en el código de la versión que instales.

### Acciones del agente, una por una

| Acción | Función | Para qué sirve |
| --- | --- | --- |
| Emitir | `mint(to, amount)` / `batchMint` | Suscripción de certificados. El receptor tiene que estar verificado y el compliance lo cuenta con `created` |
| Rescatar | `burn(from, amount)` / `batchBurn` | Rescate o amortización final |
| Congelar wallet | `setAddressFrozen(wallet, true)` | Embargo judicial, sospecha AML: la wallet no envía ni recibe |
| Congelado parcial | `freezePartialTokens(wallet, amount)` | Bloquear solo una parte (prenda, garantía, embargo parcial). Saldo libre = `balanceOf - getFrozenTokens` |
| Transferencia forzada | `forcedTransfer(from, to, amount)` | Orden judicial o sucesión. Ignora el compliance pero exige que el receptor esté verificado |
| Recupero | `recoveryAddress(lostWallet, newWallet, investorOnchainID)` | El inversor perdió la clave: mueve saldo y congelados a la wallet nueva de la misma identidad |
| Pausa | `pause()` / `unpause()` | Suspensión de negociación, evento relevante, cierre del fideicomiso |
| Metadatos | `setName`, `setSymbol`, `setOnchainID` | El token tiene su propio ONCHAINID con claims sobre la emisión (prospecto, CNV) |

### Factory y proxies

T-REX despliega con un **TREXFactory** que, en una sola transacción (`deployTREXSuite`), crea los seis contratos como proxies que apuntan a una **TREXImplementationAuthority**. Eso permite actualizar la lógica de todos los tokens a la vez y es exactamente la "base común para cada emisión" que menciona la oferta laboral: una factory, muchos fideicomisos. El **TREXGateway** suma control de quién puede usar la factory y con qué fees. Las identidades de inversores se crean con el **IdFactory** de ONCHAINID, también con proxies.

## El fideicomiso en ERC-3643

El fiduciario es dueño y agente del token; los inversores son beneficiarios con identidad verificada; el patrimonio separado se refleja en que cada fideicomiso tiene su propia suite T-REX desplegada desde la factory común. En el Código Civil y Comercial (arts. 1666 a 1707) el fiduciante transmite bienes al fiduciario, que los administra en beneficio de los beneficiarios y entrega el remanente al fideicomisario al final. Si hay oferta pública, es un fideicomiso financiero y los beneficiarios tienen certificados de participación o títulos de deuda, que es lo que se tokeniza.

| Figura legal | Quién es en la cadena | Qué controla |
| --- | --- | --- |
| Fiduciario | Owner de la suite (multisig) y Agent principal | Configuración, emisión, rescates, pausa, acciones forzadas |
| Fiduciante | ONCHAINID con claim propio; puede ser tenedor inicial | Aporta el activo; recibe tokens subordinados si los hay |
| Beneficiarios / inversores | Wallets registradas en el Identity Registry | Transferir dentro de las reglas, cobrar distribuciones |
| Fideicomisario | Identidad registrada que recibe el remanente al liquidar | Destino de la última distribución |
| Agente de KYC/AML | Claim Issuer de confianza (topic KYC, AML) | Alta, baja y revocación de claims |
| Agente de registro / ACRyP | Agent con rol limitado (freeze, recovery) | Registro de titularidad, órdenes judiciales |
| Bien fideicomitido | ONCHAINID del token con claims (contrato, tasación, prospecto) y documentos referenciados por hash | Trazabilidad del subyacente |
| Auditor / CNV | Solo lectura: eventos del token y del compliance | Fiscalización |

### Cosas que el estándar no trae y la PoC debe sumar

- **Distribuciones a beneficiarios.** ERC-3643 no paga rentas. Hacé un contrato `DistributionManager` que toma un snapshot de saldos (o usa checkpoints) y reparte una stablecoin de prueba en proporción, solo a identidades verificadas y no congeladas.
- **Clases de certificados.** Si hay VDF senior, VDF junior y CP, cada clase es un token distinto que comparte el mismo Identity Registry Storage. Muestra bien el valor del storage separado.
- **Documentos.** Hash del contrato de fideicomiso y del prospecto como claims en el ONCHAINID del token, con el PDF en IPFS o un bucket.
- **Liquidación.** Al vencimiento: pausa, última distribución, `batchBurn`, y remanente al fideicomisario.

### Marco regulatorio en Argentina

La CNV armó un régimen de representación digital (tokenización) de valores negociables por etapas, dentro de un sandbox:

- [RG 1069](https://www.boletinoficial.gob.ar/detalleAviso/primera/326947/20250613) (B.O. 13-6-2025): primera etapa del régimen de tokenización.
- RG 1081 (B.O. 21-8-2025): amplía los valores que pueden representarse digitalmente.
- [RG 1087](https://aldiaargentina.microjuris.com/2025/10/23/legislacion-la-cnv-amplia-el-regimen-de-tokenizacion-de-activos-financieros/amp/) (octubre 2025): suma acciones, ON, CEDEARs, fideicomisos financieros y FCI cerrados de crédito con activos del mundo real; exime de listado si el 100% de la emisión es digital.
- [RG 1150](https://www.argentina.gob.ar/noticias/ampliacion-del-regimen-de-tokenizacion-valores-negociables-con-oferta-publica-automatica-y) (junio 2026): admite valores emitidos bajo cualquier régimen de autorización automática, suma ETFs y prorroga el sandbox al 31-12-2027.
- Ley 27.739 (2024): da a la CNV el registro y control de los PSAV (proveedores de servicios de activos virtuales).

No pude leer el texto completo de las resoluciones, así que los requisitos concretos de custodia, registro y red no están en esta guía. Para la entrevista alcanza con saber que existe el régimen, que está en sandbox y que el fideicomiso financiero tokenizado está expresamente admitido. Valentino es abogado y probablemente sepa más del lado legal que del técnico, así que tu valor está en explicar cómo el código hace cumplir esas reglas.

## Diagramas

*Diagram: El token consulta identidad y compliance en cada transferencia (arquitectura de la suite T-REX y sus actores)*

El token no decide solo: pregunta al Identity Registry si el receptor es elegible y al Compliance si la operación respeta las reglas, y ambos dependen de registros que configura el fiduciario.

*Diagram: Una transferencia pasa solo si supera las cinco verificaciones (flujo de una transferencia · 5 verificaciones)*

Las verificaciones 1 a 3 viven en el token, la 4 en el Identity Registry y la 5 en los módulos. En la demo, cada caso bloqueado debería mostrar cuál de las cinco falló.

## Arquitectura de la PoC FideiToken

La PoC usa Foundry con TypeScript, porque es más rápido y portable. Los tests se escriben en Solidity o TypeScript con Foundry, y se pueden reutilizar fixtures del repo oficial de T-REX adaptadas a Foundry. Despliega una factory común y dos fideicomisos, "Fideicomiso Inmobiliario Palermo" (clase senior y junior) y "Fideicomiso Agro Pergamino", sobre Polygon Amoy.

### Stack

| Pieza | Elección | Por qué |
| --- | --- | --- |
| Contratos | `@erc3643org/erc-3643` 4.1.x y `@onchain-id/solidity` 2.2.x, Solidity 0.8.17 | Implementación de referencia auditada; no se reescribe |
| Framework | Foundry + forge + TypeScript | Rápido, portable, escrito en Rust |
| Red | Polygon Amoy, chain ID 80002, gas en POL | Testnet oficial de Polygon PoS |
| RPC | `https://polygon-amoy.drpc.org` o Alchemy | Público para empezar, Alchemy si hay rate limit |
| Explorer | `amoy.polygonscan.com`, verificación con `forge verify-contract` y API key de Etherscan v2 | Contratos legibles para el entrevistador |
| Faucet | `faucet.polygon.technology` o QuickNode | POL de prueba |
| Front-end | Next.js + wagmi + viem + RainbowKit | Estándar actual para dApps |
| Stablecoin de prueba | `MockUSDC` ERC-20 propio | Para distribuciones |

### Estructura del repo

```
fideitoken/
  contracts/
    modules/MaxHoldersModule.sol      # módulo propio
    modules/LockUpModule.sol          # módulo propio: sin transferencias hasta una fecha
    distribution/DistributionManager.sol
    mocks/MockUSDC.sol
  scripts/
    00-deploy-implementations.ts      # implementaciones + ImplementationAuthority
    01-deploy-factory.ts              # TREXFactory + IdFactory
    02-deploy-claim-issuer.ts         # ClaimIssuer del agente KYC
    03-deploy-fideicomiso.ts          # deployTREXSuite con parámetros por JSON
    04-onboard-investors.ts           # crea ONCHAINID, firma claims, registra
    05-demo-scenarios.ts              # corre los casos del guion de demo
  config/fideicomisos/palermo-senior.json
  test/                               # un archivo por característica
  app/                                # front-end Next.js
  docs/ARCHITECTURE.md
  deployments/amoy.json               # direcciones desplegadas
```

### Casos que la PoC demuestra

Cada uno tiene su test en Foundry y su botón en el front-end.

| # | Caso | Resultado esperado |
| --- | --- | --- |
| 1 | Ana (KYC ok, AR) recibe 1.000 FDT en la suscripción | Pasa |
| 2 | Ana transfiere a Bruno (KYC ok, AR) | Pasa |
| 3 | Ana transfiere a Carla (sin identidad) | Revierte: `Transfer not possible` |
| 4 | Ana transfiere a Diego (KYC ok, país no permitido) | Revierte por `CountryAllowModule` |
| 5 | Bruno supera el 10% del supply | Revierte por `MaxBalanceModule` |
| 6 | Un inversor 11 cuando el tope es 10 | Revierte por `MaxHoldersModule` |
| 7 | Transferencia antes de fin del lock-up | Revierte por `LockUpModule` |
| 8 | El issuer revoca el KYC de Bruno | Bruno queda no verificado y no puede recibir |
| 9 | Embargo: congelado parcial de 300 FDT de Ana | Ana solo puede mover el saldo libre |
| 10 | Orden judicial: forcedTransfer de Ana a Bruno | Pasa aunque haya lock-up |
| 11 | Ana pierde la wallet: recoveryAddress | Saldo y congelados pasan a la wallet nueva |
| 12 | Pausa por hecho relevante | Ninguna transferencia pasa; agentes sí pueden operar |
| 13 | Distribución de 10.000 mUSDC | Se reparte pro-rata, excluye congelados |
| 14 | Clases senior y junior comparten inversores | Ana registrada una sola vez sirve para las dos |
| 15 | Liquidación | Pausa, burn total, remanente al fideicomisario |

### Front-end

Tres pantallas alcanzan:

1. **Panel del fiduciario:** lista de fideicomisos desplegados, módulos activos con sus parámetros, botones de mint, freeze, forced transfer, recovery y pausa.
2. **Registro de inversores:** cada wallet con su ONCHAINID, país, claims (KYC, calificado) y estado `isVerified`.
3. **Simulador de transferencia:** elegís origen, destino y monto; antes de enviar llama `isVerified(destino)` y `compliance.canTransfer(...)` y muestra en verde o rojo qué regla bloquea. Es la pantalla que más impacto tiene en una demo.

### Seguridad y buenas prácticas que conviene mostrar

- Claves en `.env` fuera del repo, una wallet de deploy y otra de agente.
- Owner como Safe multisig en Amoy si te da el tiempo; si no, mencionarlo como siguiente paso.
- Cobertura de tests con `solidity-coverage` y análisis estático con Slither en CI (GitHub Actions).
- Las únicas líneas de Solidity propias son los módulos y el `DistributionManager`. Decirlo es un punto a favor: no se reescribe código auditado.

## Plan paso a paso con Claude Code

Son ocho etapas pensadas para unos 6 a 8 días de trabajo, cada una con un prompt listo para pegar en Claude Code desde la carpeta del proyecto. Terminá cada etapa con los tests en verde y un commit antes de pasar a la siguiente; y leé el código que genera, porque en la entrevista te van a preguntar por él.

Antes de empezar: Node 20 o superior, una wallet de MetaMask solo para testnet, POL del faucet y una API key de Etherscan (sirve para Polygonscan con la API v2).

### Etapa 1. Proyecto base (medio día)

```
Creá un proyecto Foundry con TypeScript llamado fideitoken. Instalá @erc3643org/erc-3643 (versión 4.1.x), @onchain-id/solidity (2.2.x) y dotenv. Configurá Solidity 0.8.17 con optimizer en 200 runs, la red amoy (chainId 80002, RPC desde .env) y la verificación en Polygonscan con ETHERSCAN_API_KEY. Agregá .env.example y un .gitignore que excluya .env. Antes de escribir nada, leé node_modules/@erc3643org/erc-3643/contracts y explicame en un README.md qué contratos trae, cuáles son proxies y qué módulos de compliance incluye esta versión.
```

### Etapa 2. Despliegue local de la suite completa (1 día)

```
Escribí tests de Foundry en test/deploy-suite.ts inspirado en el fixture oficial del repo de T-REX: despliega las implementaciones, TREXImplementationAuthority, TREXFactory, IdFactory de ONCHAINID y un ClaimIssuer. Después usa deployTREXSuite para crear el token "FideiToken Palermo Senior" (FDT-PS, 0 decimales) con claim topics KYC=1 y ACCREDITED=7. Creá cuatro inversores de prueba (Ana, Bruno, Carla, Diego) con su ONCHAINID; Ana y Bruno con claims firmados por el ClaimIssuer y país 32, Diego con país 76 y Carla sin identidad. Escribí un test que verifique isVerified para cada uno. Explicá cada paso con comentarios en español.
```

### Etapa 3. Tests de cada característica del token (1 día)

```
Usando el fixture, escribí un archivo de test por característica: mint y burn, transferencias permitidas y bloqueadas por identidad, freeze de wallet, freeze parcial, forcedTransfer, recoveryAddress, pause/unpause, batch operations y revocación de claim. Cada test tiene que mostrar el caso que pasa y el que revierte, con el mensaje de error exacto. Corré los tests y la cobertura con solidity-coverage, y pasame un resumen de qué queda sin cubrir.
```

### Etapa 4. Compliance modular (1 día)

```
Agregá al fixture los módulos CountryAllowModule (solo 32), MaxBalanceModule (10% del supply) y SupplyLimitModule. Después escribí dos módulos propios en contracts/modules heredando de AbstractModule de la misma versión: MaxHoldersModule (máximo de identidades distintas con saldo mayor a cero, contado por ONCHAINID y no por wallet) y LockUpModule (bloquea transferencias entre inversores hasta una fecha, pero permite mint y burn). Tests de cada uno, incluido el caso borde de una identidad con dos wallets. Explicá qué hook del compliance usa cada módulo para actualizar su estado.
```

### Etapa 5. Distribuciones y clases (1 día)

```
Creá MockUSDC (6 decimales) y un DistributionManager que, dado un token T-REX y un monto de MockUSDC, reparta pro-rata a los tenedores verificados y no congelados usando un snapshot de saldos tomado en un bloque dado. Que el fiduciario (agente) sea el único que puede crear distribuciones y que cada inversor reclame con claim(). Después desplegá una segunda clase, FDT-PJ (junior), que comparta el IdentityRegistryStorage con la senior, y testeá que Ana registrada una vez sirve para las dos. Tests de todo.
```

### Etapa 6. Deploy a Polygon Amoy y verificación (medio día)

```
Convertí el fixture en scripts numerados (00 a 05) que desplieguen en amoy leyendo parámetros de config/fideicomisos/*.json y guarden todas las direcciones en deployments/amoy.json. El script 05 tiene que ejecutar en la red los casos 1 a 15 del guion de demo y loguear el hash de cada transacción con su link a amoy.polygonscan.com. Agregá un script que verifique todos los contratos y proxies en Polygonscan. Antes de correr en Amoy, corré todo contra un nodo local de Anvil (Foundry).
```

### Etapa 7. Front-end (1 a 2 días)

```
En app/ creá un front-end Next.js con wagmi, viem y RainbowKit conectado a Amoy, que lea deployments/amoy.json. Tres pantallas: panel del fiduciario (fideicomisos, módulos activos y sus parámetros, acciones de agente), registro de inversores (wallet, ONCHAINID, país, claims, isVerified) y simulador de transferencia que, antes de enviar, consulte isVerified y compliance.canTransfer y muestre qué regla bloquea. Diseño simple y claro, en español.
```

### Etapa 8. Calidad y presentación (medio día)

```
Agregá un workflow de GitHub Actions que corra compile, tests, cobertura y Slither. Escribí docs/ARCHITECTURE.md con un diagrama mermaid de los contratos y del flujo de una transferencia, la tabla de mapeo del fideicomiso a roles on-chain, las direcciones en Amoy con links y una sección de limitaciones y próximos pasos (multisig, auditoría, oráculos de valuación, integración con un proveedor de KYC real). Revisá el README para que alguien pueda reproducir todo en 10 minutos.
```

Con esto, el repo público en tu GitHub y un video de 3 minutos recorriendo el simulador son la mejor respuesta a "pasame algún contrato que hayas desplegado".

## Preguntas probables en la entrevista

Lo más probable es que te pregunten por qué ERC-3643 y no un ERC-20, cómo se hace KYC sin exponer datos y qué pasa si un inversor pierde la wallet. Estas son respuestas cortas para practicar en voz alta.

**¿Qué diferencia a ERC-3643 de un ERC-20?**\
Es compatible con ERC-20, pero cada transferencia valida identidad y reglas de la oferta antes de mover saldo, y el emisor tiene herramientas de agente (freeze, forced transfer, recovery) que la ley exige para un valor negociable.

**¿Por qué no ERC-1400 o ERC-1404?**\
ERC-1404 solo agrega un código de restricción, sin modelo de identidad. ERC-1400 quedó como borrador y fragmentado. ERC-3643 es un EIP final, tiene implementación auditada, asociación detrás y miles de millones tokenizados.

**¿Cómo se hace KYC sin poner datos personales en la blockchain?** El proveedor de KYC verifica fuera de la cadena y firma un claim en el ONCHAINID del inversor. On-chain queda la firma y un hash; el dato real queda en el proveedor. El token solo pregunta si el claim existe y sigue válido.

**¿Qué pasa si un inversor pierde su clave?**\
El agente llama `recoveryAddress`: verifica que la wallet nueva esté vinculada a la misma ONCHAINID y mueve saldo y congelados. La titularidad vive en la identidad, no en la wallet.

**¿Cómo cumplís un embargo judicial?**\
Con `freezePartialTokens` por el monto embargado, o `setAddressFrozen` si es total. Si el juez ordena transferir, `forcedTransfer`, que ignora el compliance pero exige que el receptor esté verificado.

**¿Cómo armarías "una base común para cada emisión"?**\
Una TREXFactory con una ImplementationAuthority compartida, una plantilla de parámetros por fideicomiso (claims, módulos, agentes) y un Identity Registry Storage compartido entre emisiones del mismo fiduciario para no repetir KYC. La plataforma web es una sola y lee qué suites existen.

**¿Cómo actualizás los contratos si hay un bug?**\
Todos son proxies que apuntan a la ImplementationAuthority. Se despliega la nueva implementación y se cambia la versión ahí, con multisig y timelock. Los saldos quedan intactos.

**¿Cómo pagarías rentas a los beneficiarios?**\
El estándar no lo incluye. Un contrato de distribución con snapshot de saldos y stablecoin, solo para identidades verificadas y no congeladas, con claim del inversor para no iterar en un loop costoso.

**¿Por qué Polygon?**\
Costos de gas de centavos, compatibilidad total con EVM y herramientas, y es donde ya hay emisiones reales de ERC-3643. Para testear, Amoy (chain ID 80002).

**¿Qué riesgos ves?**\
Claves del owner y agentes (se mitigan con multisig y roles separados), dependencia del proveedor de KYC, gas de loops en distribuciones, y que el token on-chain y el registro legal del fiduciario no se desincronicen.

**Sobre tu experiencia:** decilo como lo escribiste. Trabajaste en testnets y entornos de desarrollo, y la PoC es la prueba concreta. Mostrar que leés el código oficial y no lo reescribís vale más que haber desplegado en mainnet.

### Condiciones de la propuesta

El mensaje dice USD 2.000 "por mes", así que es un pago mensual, no por proyecto. Con 4 a 6 horas por día y unos 22 días hábiles son entre 88 y 132 horas, o sea entre USD 15 y 23 por hora. Para un rol de entrada en blockchain, remoto desde Argentina, es razonable; para alguien senior en Solidity estaría abajo del mercado.

Preguntas para hacer vos:

- ¿Es contrato como monotributista con factura E (exportación de servicios) o relación de dependencia? ¿Se paga en dólares, en cuenta del exterior o en stablecoins?
- ¿Las 4 a 6 horas son fijas o varían por semana? ¿Hay horario de reuniones?
- ¿Hay periodo de prueba? ¿Quién revisa el código y quién audita antes de mainnet?
- ¿Cuántas emisiones tienen planificadas y con qué activos (inmuebles, agro, créditos)?
- ¿Quién es el fiduciario y quién hace el KYC hoy?
- Tu pausa de febrero: confirmá que se puede organizar como pausa sin cobro y retomar en marzo.

## Fuentes

- [npm: @erc3643org/erc-3643](https://www.npmjs.com/package/@erc3643org/erc-3643) (4.1.3), [npm: @tokenysolutions/t-rex](https://www.npmjs.com/package/@tokenysolutions/t-rex) (4.1.6), [npm: @onchain-id/solidity](https://www.npmjs.com/package/@onchain-id/solidity) (2.2.1)
- Repos de referencia: [ERC-3643/ERC-3643](https://github.com/ERC-3643/ERC-3643), [TokenySolutions/T-REX](https://github.com/TokenySolutions/T-REX), [onchain-id/solidity](https://github.com/onchain-id/solidity)
- [EIP-3643](https://eips.ethereum.org/EIPS/eip-3643) y la documentación de [docs.erc3643.org](https://docs.erc3643.org)
- [Polygon: endpoints RPC y Amoy](https://docs.polygon.technology/pos/reference/rpc-endpoints.md) · [Polygonscan Amoy](https://amoy.polygonscan.com/) · [Faucet de Polygon](https://faucet.polygon.technology/)
- [CNV RG 1069, Boletín Oficial](https://www.boletinoficial.gob.ar/detalleAviso/primera/326947/20250613) · [Resumen RG 1087 (Microjuris)](https://aldiaargentina.microjuris.com/2025/10/23/legislacion-la-cnv-amplia-el-regimen-de-tokenizacion-de-activos-financieros/amp/) · [CNV RG 1150 (argentina.gob.ar)](https://www.argentina.gob.ar/noticias/ampliacion-del-regimen-de-tokenizacion-valores-negociables-con-oferta-publica-automatica-y)

Los nombres de funciones y módulos salen de la implementación de referencia v4; confirmalos contra el código que instales, porque la lista de módulos cambia entre versiones.

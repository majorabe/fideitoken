# Infraestructura de producción FideiToken

Dec 17, 2026 · @Majo

Este documento describe el destino de producción. El repositorio de hoy es un prototipo local: Anvil, SQLite, Mailpit y claves de prueba. Todavía se está trabajando. El estado actual está en [docs/DECISIONES.md](docs/DECISIONES.md).

## Resumen

Para operar FideiToken en producción hacen falta unos 12 componentes, no solo un servidor web. El costo estimado arranca en **USD 150 a 400 por mes** en la etapa piloto, sin contar KYC por verificación ni asesoría legal.

Tres supuestos frecuentes que conviene ajustar:

- **“Lo demás va por Polygon porque es una red pública”.** Polygon guarda los tokens y los claims, pero tu app no habla con la red sola: necesita un nodo RPC (Alchemy, Infura o QuickNode), POL para pagar el gas, claves que firmen transacciones y un indexador que lea los eventos. Todo eso lo operás vos.
- **“Los correos van solos en los correos personales”.** El magic link lo envía tu servidor, no el usuario. En local lo atrapa Mailpit (el contenedor `email-trex`), pero en producción hace falta un proveedor SMTP transaccional (Resend, Postmark o Amazon SES) y un dominio propio con SPF, DKIM y DMARC. Sin eso los mails caen en spam o Gmail los rechaza, y nadie puede iniciar sesión.
- **“Los datos quedan en la base”.** El KYC incluye DNI, selfies y comprobantes: son datos personales protegidos por la Ley 25.326. Necesitan almacenamiento cifrado aparte, backups, control de acceso y registro de la base ante la AAIP.

La parte más delicada no es el servidor sino las **claves**: la del Trusted Issuer (firma los claims de KYC) y las de owner y agent de cada token T-REX. Si una se filtra, alguien puede habilitar inversores falsos o mover tokens.

## Arquitectura de producción

*Diagram: La plataforma opera sus propios servicios y llega a Polygon por RPC (arquitectura de producción · plataforma, Polygon y operación)*

La app en Vercel es el centro: guarda datos en Postgres y S3, envía mails por un proveedor transaccional y firma con claves en KMS. Polygon solo guarda los contratos; la app llega a él a través de un nodo RPC y lee sus eventos con webhooks.

## Componentes y opciones

La recomendación para una sola persona técnica es usar servicios gestionados en todo lo posible y reservar el trabajo propio para claves, contratos y cumplimiento.

| Componente | Para qué sirve | Opción recomendada | Alternativas |
| --- | --- | --- | --- |
| Hosting de la app Next.js | Web pública, panel admin y API (Auth.js, KYC, claims) | Vercel Pro | Render, Railway, AWS (ECS o App Runner) |
| Base de datos | Usuarios, sesiones, estado KYC, emisiones, roles | Neon o Supabase Postgres con backups diarios y restauración a un punto en el tiempo | AWS RDS Postgres |
| Almacenamiento de documentos KYC | DNI, selfies, comprobantes de domicilio y origen de fondos | AWS S3 con cifrado SSE-KMS, bucket privado y URLs firmadas de corta duración | Cloudflare R2, Supabase Storage |
| Verificación KYC | Validar identidad y listas de sanciones (PEP, UIF, OFAC) | Proveedor con cobertura en Argentina: Sumsub, Didit o Veriff | Revisión manual en etapa piloto |
| Email transaccional | Magic links, avisos de KYC, notificaciones de emisión | Resend o Postmark | Amazon SES (más barato, más configuración) |
| Dominio y DNS | Dominio propio, SPF, DKIM, DMARC para el mail | Cloudflare DNS | Route 53 |
| SSL y CDN | HTTPS, caché de estáticos, protección DDoS y WAF | Incluido en Vercel + Cloudflare | AWS CloudFront |
| Wallet embebida | Wallet de cada inversor sin seed phrase | Privy | Magic, Dynamic, Web3Auth |
| RPC de Polygon | Leer estado y enviar transacciones a Amoy y mainnet | Alchemy | Infura, QuickNode (siempre con un segundo proveedor como respaldo) |
| Gestión de claves | Firmar claims del Trusted Issuer y operar como agent | AWS KMS (clave secp256k1 que nunca sale del HSM) | Fireblocks, Turnkey, Google Cloud KMS |
| Multisig de control | Owner de TREX Factory, tokens, IdentityRegistry y ClaimTopicsRegistry | Safe en Polygon, 2 de 3 firmantes | Safe 3 de 5 cuando haya más socios |
| Gas | Pagar deploys, emisiones, transferencias forzadas y claims | Wallet operativa con POL y alerta de saldo bajo | Paymaster de Privy o Biconomy para patrocinar gas de inversores |
| Indexado de eventos | Saber quién tiene cuánto, transferencias, freezes, claims | Webhooks de Alchemy + tabla propia en Postgres | The Graph, Goldsky, Ponder |
| Monitoreo y alertas | Errores, caídas, transacciones fallidas, saldo de gas | Sentry + Better Stack (uptime y logs) | Grafana Cloud, OpenZeppelin Monitor, Tenderly |
| CI/CD y repositorio | Tests, deploy automático, verificación de contratos | GitHub + GitHub Actions + Foundry o Hardhat | GitLab CI |
| Secretos | API keys, credenciales SMTP, DB URL | Variables cifradas de Vercel + AWS Secrets Manager | Doppler, 1Password Secrets |

### Notas sobre las piezas críticas

- **Clave del Trusted Issuer.** La plataforma firma los claims de KYC. Si la clave vive en un `.env`, cualquier fuga del servidor permite emitir claims falsos. En KMS la app pide la firma pero nunca ve la clave, y cada firma queda registrada en CloudTrail.
- **Owner y agent.** El owner (puede cambiar registros, agentes y compliance) va en Safe multisig, nunca en una sola wallet. El agent operativo (mint, freeze, forced transfer) puede ser una clave en KMS con permisos acotados, porque el multisig puede revocarlo.
- **Roles admin por wallet.** Está bien autenticar admins por wallet, pero conviene sumar una segunda verificación (passkey o 2FA) en el panel y una lista de wallets admin guardada en la base, auditada.
- **Privy.** Revisar dónde guarda los datos personales y firmar su DPA, porque también es un encargado de tratamiento bajo la Ley 25.326.

## Entornos, CI/CD y secretos

Hacen falta tres entornos separados, cada uno con su base, sus claves y su red. Nada de producción se comparte con los otros.

| Entorno | Red | Base de datos | Claves | Email |
| --- | --- | --- | --- | --- |
| Local | Anvil o Amoy | Postgres en Docker | Claves de prueba en `.env` | Mailpit (`email-trex`) |
| Staging | Polygon Amoy (testnet) | Base propia de staging | Clave KMS de staging, Safe de prueba | Proveedor real con subdominio `staging.` |
| Producción | Polygon PoS mainnet | Base de producción con backups | KMS de producción, Safe 2 de 3 | Proveedor real, dominio principal |

### Flujo de despliegue

1. Cada cambio entra por pull request en GitHub, con tests de contratos (Foundry) y de la app.
2. Al hacer merge a `main`, GitHub Actions despliega a staging y corre pruebas contra Amoy.
3. La promoción a producción es manual y deja registro (tag de versión).
4. Los contratos se despliegan con scripts versionados y se verifican en Polygonscan. Las direcciones quedan guardadas en el repositorio.
5. Las migraciones de base se corren con Prisma o Drizzle, nunca a mano.

### Secretos

- Ningún secreto en el repositorio. Activar el escaneo de secretos de GitHub.
- Cada entorno tiene sus propias API keys (Alchemy, Privy, SMTP, KYC).
- Las claves que firman transacciones viven en KMS o en Safe, nunca en variables de entorno.
- Rotar credenciales cada 90 días o cuando alguien deja el proyecto.

## Costo mensual estimado

En etapa piloto (hasta unos 500 inversores) el total ronda **USD 150 a 400 por mes** más KYC por verificación. Son precios de lista aproximados a diciembre de 2026: hay que confirmarlos en cada proveedor antes de presupuestar.

| Componente | Piloto (USD/mes) | Crecimiento (USD/mes) | Comentario |
| --- | --- | --- | --- |
| Vercel Pro | 20 | 20 a 150 | Por miembro del equipo, más uso |
| Postgres gestionado (Neon o Supabase) | 20 a 25 | 70 a 150 | Backups y restauración incluidos |
| S3 + KMS (documentos y claves) | 5 a 15 | 20 a 50 | KMS cobra por clave y por firma |
| Email transaccional (Resend o Postmark) | 0 a 20 | 20 a 50 | Plan gratuito alcanza para probar |
| Dominio, DNS y CDN (Cloudflare) | 2 | 2 a 25 | Dominio unos USD 15 al año |
| Privy | 0 a 100 | 300 o más | Depende de usuarios activos por mes |
| RPC (Alchemy + respaldo) | 0 a 50 | 50 a 200 | El plan gratuito sirve en Amoy |
| Gas en POL | 10 a 50 | 50 a 200 | Deploy de cada emisión y claims; sube si patrociás gas |
| Sentry + Better Stack | 0 a 55 | 55 a 120 | Errores, uptime y logs |
| GitHub | 0 a 4 | 4 a 20 | Actions incluido en el plan |
| Secretos (AWS Secrets Manager) | 2 a 5 | 5 a 15 | Unos USD 0,40 por secreto |
| **Total infraestructura** | **\~150 a 400** | **\~600 a 1.000** | Sin KYC ni servicios profesionales |
| KYC por verificación | 1 a 3 por persona | Igual o menos con volumen | Se paga por uso, no por mes |

Fuera de la tabla quedan costos que no son de infraestructura pero tienen que estar en el presupuesto: auditoría de seguridad de contratos y configuración (USD 5.000 a 30.000 por única vez según alcance), asesoría legal del fideicomiso y CNV, y un seguro de ciberriesgo si se custodian datos de muchos inversores.

## Responsabilidades y riesgos de operar sola

Con una sola persona técnica, el mayor riesgo no es una caída del servidor sino depender de una persona para firmar, recuperar o responder. Estas son las tareas que quedan a cargo de quien opere la plataforma.

| Responsabilidad | Frecuencia | Qué pasa si no se hace |
| --- | --- | --- |
| Revisar alertas de errores, uptime y transacciones fallidas | Diaria | Inversores sin poder entrar o transferir sin que nadie se entere |
| Recargar POL en la wallet operativa | Semanal o por alerta | Se frenan claims, mints y transferencias forzadas |
| Revisar KYC pendientes y alertas de listas de sanciones | Diaria | Incumplimiento de UIF y demoras para inversores |
| Probar la restauración de backups | Mensual | Un backup que nunca se probó puede no servir |
| Actualizar dependencias y parches de seguridad | Mensual | Vulnerabilidades conocidas expuestas |
| Rotar credenciales y revisar accesos | Trimestral | Accesos viejos que siguen activos |
| Revisar firmantes del Safe y permisos de agent | Trimestral y en cada cambio de equipo | Pérdida de control sobre los contratos |
| Responder incidentes de seguridad o filtración | Cuando ocurra | Obligación de notificar bajo la Ley 25.326 y riesgo reputacional |

### Riesgos principales y cómo mitigarlos

- **Persona única (bus factor 1).** Documentar runbooks, dejar un segundo firmante técnico en el Safe y un acceso de emergencia guardado (break-glass) en manos del fiduciario.
- **Pérdida o robo de claves.** KMS para claves calientes, Safe 2 de 3 con firmantes en dispositivos distintos (hardware wallet), y procedimiento escrito para rotar el agent.
- **Mails que no llegan.** SPF, DKIM y DMARC bien configurados, monitoreo de rebotes y un método de login alternativo (passkey o wallet) para no quedar bloqueados.
- **Caída del RPC.** Dos proveedores configurados y conmutación automática.
- **Fuga de datos KYC.** Cifrado, accesos mínimos, logs de quién abre cada documento, y política de retención y borrado.
- **Errores en contratos.** Auditoría antes de mainnet, pruebas completas en Amoy y uso de los contratos estándar de TREX Factory sin modificaciones caseras.
- **Regulatorio.** Registrar la base de datos ante la AAIP, definir el responsable del tratamiento y alinear los roles on-chain con el contrato de fideicomiso.

## Plan de puesta en producción

Conviene llegar a mainnet en cuatro etapas, y no pasar a la siguiente sin cumplir la condición de salida de la anterior.

1. **Base (semanas 1 a 2).** Dominio, Cloudflare, proveedor de email con SPF, DKIM y DMARC, base gestionada, Vercel y repositorio con CI. Condición de salida: el magic link llega a Gmail y Outlook sin caer en spam.
2. **Staging en Amoy (semanas 3 a 6).** TREX Factory desplegada en Amoy, Trusted Issuer firmando con KMS, Safe de prueba como owner, Privy y KYC en modo sandbox, indexado y alertas funcionando. Condición de salida: una emisión completa de punta a punta (alta, KYC, claim, mint, transferencia, freeze) sin intervención manual.
3. **Preparación de mainnet (semanas 7 a 10).** Auditoría de contratos y configuración, Safe 2 de 3 con firmantes reales, registro ante la AAIP, runbooks de incidentes y prueba de restauración de backups. Condición de salida: auditoría sin hallazgos críticos abiertos.
4. **Piloto en mainnet (semana 11 en adelante).** Primera emisión con pocos inversores y montos acotados, monitoreo diario y revisión a los 30 días antes de abrir más emisiones.

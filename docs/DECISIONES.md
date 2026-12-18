# Cómo funciona FideiToken hoy

Alineado con el código el 18 de diciembre de 2026. El estándar, contrato por contrato, está en [GUIA.md](GUIA.md). Lo que falta para completar el prototipo está en [PLAN.md](PLAN.md). La infraestructura de producción está en [Infraestructura de producción FideiToken.md](../Infraestructura%20de%20producción%20FideiToken.md).

![Recorrido del inversor en T-REX: KYC fuera de la cadena, sello e identidad dentro](flujo-trex-inversor.png)

El dibujo separa las dos mitades. Arriba, la persona y sus documentos. Abajo, el sello y las reglas. Sin el sello firmado, el token no se mueve.

Este repositorio es un **prototipo local**. Corre en Anvil, con SQLite y Mailpit. Todavía se está trabajando.

## Quién entra y qué ve

Hay dos perfiles. El email decide la pantalla. El rol on-chain decide qué cuenta de Anvil puede operar el contrato.

| Email | Pantalla | Qué ocurre en esta prueba |
| --- | --- | --- |
| `majo@trex.com` | `/admin` y `/propietaria` | La sesión de administración alcanza para desplegar, emitir, congelar, pausar y crear una distribución. El servidor firma con las cuentas públicas de Anvil: la 0 despliega, la 1 opera como agente, la 2 firma el KYC. |
| Cualquier otro | `/cuenta` | El servidor crea una wallet para ese email. La clave queda cifrada en SQLite y el servidor la usa para activar la cuenta, transferir y cobrar. |

Conectar MetaMask o Rabby muestra la cuenta en la barra. En este prototipo los botones del panel no esperan esa firma. En producción el inversor firma con su wallet embebida, el agente y el emisor firman desde KMS, y la propietaria firma en un Safe.

El código de acceso lo manda Auth.js por SMTP a Mailpit (`localhost:1025`). Se lee en `http://localhost:2819` y se carga en la misma pantalla.

## El circuito, en orden

| Paso | Qué pasa | Dónde está hoy |
| --- | --- | --- |
| 1. Entra | Pide un código a su email y abre sesión. | Hecho. Auth.js y Mailpit. |
| 2. Wallet | Existe antes del KYC, porque el claim se ata a esa dirección. En producción la clave es del inversor (Privy u otro proveedor que deje exportarla). | Hecho como wallet del prototipo. La clave pasa por el servidor y se guarda cifrada. Ese atajo es solo para Anvil. |
| 3. KYC | Nombre, documento, domicilio, origen de fondos y las dos caras del DNI. Quedan fuera de la cadena. | Hecho en `/cuenta`. Los archivos se guardan en el disco del servidor, no en S3. |
| 4. Aprobación | Una persona de administración aprueba o rechaza. Si rechaza, tiene que escribir el motivo. | Hecho en `/admin/kyc`. La revisión es manual. Sumsub, Didit o Veriff reemplazarían esa revisión, no la wallet. |
| 5. Sello | La plataforma firma «KYC aprobado» con una clave que no es la dueña del token. | Hecho. Topic 1. La clave de la prueba vive en `secrets/kyc-issuer.json`. |
| 6. ONCHAINID | Identidad del inversor. Guarda el claim y las claves. No guarda el DNI. | Hecho con `IdFactory`. El inversor confirma el claim desde su cuenta. El servidor firma esa confirmación con la wallet del email. |
| 7. Identity Registry | `wallet → identidad` y el país. `isVerified` da verdadero recién cuando el claim está. | Hecho. El registro se comparte entre fideicomisos. |
| 8. Token | Cada mint y cada transferencia pregunta si el receptor está verificado y si entra en las reglas. | Hecho con `TREXFactory`. País, saldo máximo y cupo de inversores están enchufados. |
| 9. Dinero | El inversor elige un fideicomiso, declara un monto y después cobra la renta en USDC de prueba. | Hecho. El cobro aparece en Mis cobros. Después de cobrar, la pantalla muestra la parte que se pagó, calculada con el snapshot. |
| 10. Recuperación | Si pierde la wallet, repite el KYC. Un agente mueve el saldo a una wallet nueva de la misma identidad. | Hecho en `/admin/recuperacion`. |

## Cómo se lee una transferencia

El token hace dos preguntas, en este orden:

1. **¿El receptor está en el registro, con un claim vigente de un emisor de confianza?** Lo responde el Identity Registry.
2. **¿La operación entra en los límites de la oferta?** Lo responde el compliance: país, tope de tenencia y cupo de inversores.

Las dos tienen que decir que sí. Si falta el sello, no se llega a evaluar el cupo. Si el sello está y el cupo está lleno, la transferencia se rechaza igual.

## Qué pide el formulario y qué hace la cadena

El alta de un fideicomiso guarda el contrato, el prospecto, el lock-up y el resto de la ficha en SQLite. En la cadena, al desplegar, se activan país, saldo máximo y tope de inversores. El lock-up, el tope de emisión, la quema, el congelamiento parcial, la transferencia forzada y la revocación del claim todavía no tienen botón ni módulo activo. Están listados en el plan.

Las rentas las reparte `contracts/distribution/Distributor.sol`: foto de saldos al crear la distribución y un cobro por inversor.

## Red

La red de destino es Polygon. Amoy es la testnet. Este prototipo corre la misma suite en Anvil, chain id 31337. El despliegue de Amoy todavía no existe.

## Qué no es este prototipo

- No es producción, ni un producto cerrado.
- No es custodia de producción. En Anvil el servidor sí usa claves de prueba para poder recorrer el circuito.
- No es Privy. La wallet del email ocupa su lugar.
- No es un proveedor externo de KYC. La administración aprueba a mano.
- La clave que firma claims no está en un KMS. Está en un archivo local que no se sube a git.
- MetaMask y Rabby no reemplazan el KYC. En producción siguen sirviendo para firmar, cuando esa firma se pida de verdad.

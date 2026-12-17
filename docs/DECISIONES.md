# Decisiones de KYC y de la cartera del inversor

Acordadas el 17 de diciembre de 2026. Esta es la arquitectura con la que sigue el proyecto. El estándar, contrato por contrato, está en [GUIA.md](GUIA.md).

![Recorrido del inversor en T-REX: KYC fuera de la cadena, sello e identidad dentro](flujo-trex-inversor.png)

El dibujo separa bien las dos mitades. Arriba, la persona y sus documentos. Abajo, el sello y las reglas. La frase del pie es la regla del sistema: sin el sello firmado, el token no se mueve.

Los números del dibujo cuentan la historia del inversor. Las flechas de la fila de abajo (identidad, registro, token, compliance) son la pregunta que el token hace en cada transferencia, no el orden en que se escriben los contratos. El orden de escritura, en esta prueba y en producción, es el de la tabla.

| Paso del dibujo | Qué significa | Orden real | En esta prueba |
| --- | --- | --- | --- |
| 1. Inversor | Entra a la plataforma. En producción, con email. | Primero tiene una sesión. | Entra con la cartera de prueba, o con MetaMask o Rabby. El email llega con Privy. |
| 2. Wallet embebida | Se crea sola. La clave es del inversor, no de la plataforma. | Existe antes del KYC, porque el claim se ata a esa dirección. | Cartera local en el navegador, exportable desde `/kyc`. Privy ocupa este mismo lugar después, sin cambiar el token. |
| 3. KYC | DNI, prueba de vida y origen de fondos, en una base privada. | Después de tener wallet. Antes de firmar. | El botón «Verificar esta cartera» hace de aprobación. No hay base de documentos todavía. |
| 4. Plataforma firma | Un Trusted Issuer firma «KYC aprobado». | La firma se calcula cuando ya existe la ONCHAINID, porque el mensaje incluye esa dirección. | `ClaimIssuer` de la plataforma, topic 1. La clave está en `secrets/kyc-issuer.json` y no es la del deployer. |
| 5. ONCHAINID | Identidad del inversor. Guarda el claim y la clave de gestión. No guarda el DNI. | Se crea y se vincula a la wallet antes de guardar el claim. | `IdFactory`. La wallet del inversor es la clave de gestión y es quien llama `addClaim`. |
| 6. Identity Registry | `wallet → identidad`. Lista de quien puede tener el token. También guarda el país. | Junto con la identidad, antes del claim. `isVerified` solo da verdadero cuando el claim ya está. | `registerIdentity`, país 032 (Argentina). |
| 7. Token T-REX | En cada mint y cada transferencia pregunta si el receptor está verificado. | Es el contrato que ya existe cuando el inversor llega. La pregunta corre en cada movimiento. | Token `FDT` desplegado con `TREXFactory`. Sin claim, el mint revierte. |
| Compliance | Límites de la oferta: país, tope, cupo. | Se consulta después de la verificación, en la misma transferencia. | `ModularCompliance` está desplegado. Los módulos de país, tope y cupo se enchufan sin cambiar el token. |
| Agente | Recupera los tokens si el inversor pierde la wallet. | Después de un KYC nuevo, sobre la misma identidad. | `recoveryAddress` está en el token. La pantalla todavía no lo llama. |

## Cómo se lee una transferencia

El token hace dos preguntas, en este orden:

1. **¿El receptor está en el registro, con un claim vigente de un emisor de confianza?** Lo responde el Identity Registry. Mira la ONCHAINID de esa wallet, el topic que exige el Claim Topics Registry y la firma contra el Trusted Issuers Registry.
2. **¿La operación entra en los límites de la oferta?** Lo responde el compliance: país, tope de tenencia, cupo de inversores.

Las dos tienen que decir que sí. Si falta el sello, no se llega a evaluar el cupo. Si el sello está y el cupo está lleno, la transferencia se rechaza igual. El cuadro verde del dibujo es esa conjunción.

## KYC

Nadie recibe FideiToken si su wallet no está vinculada a una identidad con un claim de KYC vigente.

El legajo queda fuera de la cadena. En la cadena entra el claim firmado y, cuando el compliance lo necesita, el código de país. En esta prueba el país es 032.

### Quién firma

En la prueba firma la plataforma. No hay un proveedor externo todavía.

- El emisor es un `ClaimIssuer` (ONCHAINID) registrado en el Trusted Issuers Registry para el topic 1.
- La clave que firma los claims es otra cuenta. No es la cuenta que despliega ni la dueña del token.
- El deployer administra el emisor y puede rotar la clave de firma. Es agente del token y del registro. No tiene el propósito 3, así que un claim firmado con su clave no es válido.
- La clave privada se genera en el deploy y se guarda en `secrets/kyc-issuer.json`. Esa carpeta no se sube a git. La dirección pública queda en `frontend/public/config/contracts.local.json`.

### Puerta para otro proveedor

El token, el registro y el compliance no conocen a «la plataforma». Solo aceptan un claim cuyo emisor esté en el Trusted Issuers Registry.

`IKycProvider` es la interfaz de la aplicación. `PlatformKycProvider` es la implementación de esta prueba. `KycProviderDirectory` lista los proveedores. Sumar el proveedor que revise DNI y prueba de vida es:

1. Desplegar otro contrato que implemente `IKycProvider`, con su propio `ClaimIssuer` y su propia clave de firma.
2. Registrarlo en el directorio.
3. Llamar `addTrustedIssuer` en el registro que ya desplegó `TREXFactory`.

Los contratos del token no se modifican. El cuadro 4 del dibujo puede pasar de «la plataforma» a «la plataforma o el proveedor» sin redibujar el resto.

### Cómo se aprueba en la prueba

El botón de `/kyc` ocupa el lugar del cuadro 3 y dispara el 4, el 5 y el 6:

1. El deployer crea la ONCHAINID del inversor y la registra en el Identity Registry. La wallet del inversor queda como clave de gestión.
2. La clave del emisor firma el claim. La firma no sale de `secrets/`.
3. La wallet del inversor llama `addClaim` en su identidad. La plataforma no custodia esa clave y no puede escribir el claim por él.

Sin el paso 3, `isVerified` sigue en falso y el token rechaza el mint.

## Cartera del inversor

El cuadro 2 es una wallet embebida, no custodial. La clave queda del lado del inversor. Ni la plataforma ni quien opera el deploy custodian fondos.

- En la prueba se crea en el navegador y la clave queda en `localStorage`. Se exporta desde `/kyc`.
- MetaMask y Rabby siguen disponibles para quien ya maneja su propia cartera, y para la cuenta que despliega.
- Privy (o Web3Auth) reemplaza el adaptador de la cartera embebida cuando haya email. El token sigue mirando la dirección, no la marca de la cartera. El proveedor tiene que permitir exportar la clave.
- Custodia de la plataforma queda fuera. Concentra la responsabilidad de seguridad y la regulatoria en el operador.

### Si el inversor pierde la clave

Es el cuadro del agente. Se repite el KYC, se vincula una wallet nueva a la misma ONCHAINID y un agente llama `recoveryAddress`. Los tokens siguen a la persona verificada. La identidad no se borra con la clave perdida.

## Red

El dibujo dice Polygon. Esa es la red de destino: Amoy para la prueba pública y Polygon para la operación. Anvil corre la misma suite en la máquina local. Cambiar de red no cambia los contratos ni el recorrido.

## Qué no es esta prueba

- No es el alta con DNI, selfie y origen de fondos. Ese legajo es el cuadro 3 y todavía no tiene base de datos.
- No es Privy. La cartera de prueba ocupa su lugar hasta enchufar el adaptador.
- No es custodia.
- La ruta que firma el claim solo corre contra Anvil, en la máquina local, leyendo `secrets/kyc-issuer.json`.

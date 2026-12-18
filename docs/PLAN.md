# Plan para completar FideiToken

La meta es que la prueba local haga, de punta a punta, lo mismo que va a hacer producción: el circuito de cada actor, las reglas on-chain, los datos off-chain, una pantalla que se entienda y tests que demuestren cada caso. Después se repite en Polygon Amoy. Los servicios gestionados (Vercel, Postgres, S3, KMS, Privy, correo real) vienen cuando ese circuito ya cierra en testnet. Están descriptos en `Infraestructura de producción FideiToken.md`.

## El circuito, dicho para los cuatro actores

**Inversor.** Entra con su email. Recibe una wallet. Carga el KYC una sola vez. Cuando administración aprueba, confirma el sello en su identidad. Elige un fideicomiso, declara cuánto invierte y, cuando el agente emite, ve los tokens en la cartera. Puede transferir solo a alguien verificado y dentro de las reglas. Cobra distribuciones. Si pierde la wallet, entra con el mismo email, repite el KYC y el agente le mueve el saldo.

**Administración.** Revisa la cola de KYC y aprueba o rechaza con motivo. Emite, quema, congela, pausa, fuerza una transferencia y recupera una wallet. Carga una distribución. No es dueña de los contratos.

**Propietaria.** Crea el fideicomiso, elige países, topes y agentes, y despliega la suite con la TREX Factory. Puede dar y quitar el rol de agente. En producción ese lugar lo ocupa un Safe de varias firmas, no una sola cuenta.

**La cadena.** No ve el DNI. Ve un claim firmado, la identidad, el país y el saldo. En cada movimiento pregunta dos cosas: si la persona está verificada y si la operación entra en las reglas del fideicomiso.

Hoy el inversor, la aprobación, el sello, el mint, la transferencia con país y topes, la distribución y la recuperación ya se pueden recorrer en Anvil. En este prototipo esas transacciones las firma el servidor con las cuentas de Anvil y con la wallet del email. El resto de este plan es lo que todavía no se puede mostrar.

## Fase 1. Cerrar el circuito en Anvil

Cada ítem sale con botón en la pantalla del actor que lo usa, un texto corto de qué hace, y un test que cubre el caso que pasa y el que revierte.

1. Lock-up de verdad. El formulario ya pide los días. El módulo tiene que frenar transferencias entre inversores hasta esa fecha y dejar pasar el mint.
2. Tope de emisión (`SupplyLimit`) alineado con la supply máxima del formulario.
3. Acciones de agente que el token ya permite y la pantalla no llama: quemar, congelar un monto, transferencia forzada y operaciones en lote.
4. Revocar el claim. Si el KYC vence o se rechaza después, la wallet deja de estar verificada y no puede recibir.
5. Claim de inversor calificado (topic 7), además del KYC (topic 1), activable por fideicomiso.
6. Historial de eventos del fideicomiso, con filtro y exportación: mints, freezes, recuperaciones y cambios de reglas.
7. Simulador visible antes de cada transferencia: dice qué regla la frena, sin enviar la transacción. La cartera ya consulta `canTransfer`. Hay que mostrar el motivo con el mismo lenguaje en todas las pantallas.

## Fase 2. Tests y seguridad de la prueba

1. Un archivo de Foundry por caso de [GUIA.md](GUIA.md): mint, transferencia permitida, sin identidad, país no permitido, saldo máximo, cupo, lock-up, revocación, congelado parcial, transferencia forzada, recuperación, pausa, distribución que no se cobra dos veces, y dos clases que comparten el registro.
2. Tests de la app para el alta, el KYC y el rechazo sin motivo.
3. Claves separadas y documentadas: cuenta 0 dueña, cuenta 1 agente, cuenta 2 emisor. Ninguna clave de firma en el cliente.
4. La wallet del email sigue siendo solo de Anvil. En producción esa clave no pasa por el servidor: la guarda Privy u otro proveedor que deje exportarla.
5. Validación en el servidor de todo lo que el formulario marca como obligatorio, no solo en el navegador.
6. Dejar de firmar en el servidor con claves de Anvil cuando el prototipo salga de la máquina local. El inversor confirma en su wallet. El agente y el emisor piden la firma a KMS. La propietaria firma en el Safe.

## Fase 3. Que cualquiera lo entienda

1. Misma estética en todos los formularios: borde, asterisco en lo obligatorio y el mismo botón para elegir un archivo. Hecho en la prueba local.
2. Cada pantalla dice quién está operando y qué puede hacer. Lo que no le corresponde no se muestra. La sesión y el rol de la cadena ya están separados en la barra y en la ayuda. Falta que el texto de cada botón coincida con quién firma de verdad en este prototipo.
3. La ayuda del panel explica cada acción con el mismo vocabulario que esta carpeta: claim, registro, compliance, agente, propietaria.
4. Recorrer el guion de [demo.md](demo.md) sin intervención en la base ni en la consola.

## Fase 4. La misma suite en Amoy

1. Scripts de despliegue versionados. Las direcciones quedan en el repo.
2. Contratos verificados en el explorador.
3. El guion de la demo, corrido en Amoy, con el hash de cada transacción.
4. La app apunta a Amoy con una variable, sin cambiar pantallas.

La condición de salida es una emisión completa: alta, KYC, claim, mint, transferencia, congelamiento y recuperación, sin tocar la base a mano.

## Fase 5. Piezas de producción

Recién acá se cambia la infraestructura local por la del documento de producción, en este orden:

1. Dominio, DNS y correo real. El código de acceso llega a Gmail y Outlook.
2. Postgres gestionado en lugar de SQLite, y los documentos de KYC en un bucket privado.
3. Privy para la wallet del inversor. MetaMask queda para quien ya tiene cartera.
4. La clave del emisor y la del agente en KMS. El owner en un Safe. El agente queda con permisos que el Safe puede revocar.
5. Indexado de eventos, alertas y CI que corre los tests en cada cambio.

Mainnet queda después de una auditoría y del registro de la base ante la AAIP. No es parte de esta prueba.

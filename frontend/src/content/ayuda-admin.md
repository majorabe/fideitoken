## Dos cosas distintas

La barra dice Sesión. Eso es el email con el que entraste, no un rol de la cadena.

- **Administración.** `majo@trex.com`. Abre `/admin` y `/propietaria`. El email no es una wallet. En este prototipo local, el servidor firma las acciones con las cuentas de Anvil.
- **Inversor.** Cualquier otro email. Abre `/cuenta`. La plataforma le crea una wallet. No instala MetaMask.

Los nombres de abajo son **cuentas de la cadena**. En esta prueba las tres primeras son cuentas fijas de Anvil. En producción, la propietaria es un Safe de varias firmas, el agente es una clave con permisos limitados y el inversor tiene su propia wallet.

### Propietaria
Configura los contratos y asigna agentes. Es la dueña de la suite: despliega fideicomisos por la [TREX Factory](#trex-factory) y puede otorgar o revocar el rol de agente. En Anvil esa cuenta es la 0. En este prototipo el servidor firma el despliegue con esa cuenta. No es otro login.

### Agente
Opera el token y el registro. Emite, congela, pausa, recupera wallets y registra inversores verificados. No es la dueña de los contratos. En Anvil ese rol lo tiene la cuenta 1. En este prototipo el servidor firma esas acciones con esa cuenta.

### Trusted Issuer
Firma los [claims](#claim) de KYC. No es una persona que entra a la web. Hoy lo hace el servidor, con la cuenta 2. Sin un emisor de confianza y un topic activo, el inversor no queda verificado.

### Inversor
La persona que entró con su email. Solo opera su cartera, y únicamente si está verificada. Puede recibir tokens, transferirlos cuando el [compliance](#compliance) lo permite y cobrar distribuciones. No despliega, no emite y no cambia reglas.

## Wallets

MetaMask y Rabby son programas del navegador. En producción sirven para firmar. En este prototipo la barra puede mostrar la cuenta conectada; los botones del panel firman desde el servidor con las cuentas de Anvil.

La wallet del inversor se crea con su email. En esta prueba la clave queda cifrada en la base, para no pedirle que instale nada. En producción esa clave no pasa por el servidor: la guarda una wallet embebida (Privy u otra) y el inversor puede exportarla. MetaMask sigue disponible para quien ya tenga su propia cartera.

La revisión del KYC es otra cosa. Hoy la hace una persona en `/admin/kyc`. Más adelante un proveedor de identidad puede hacer esa revisión. Eso no reemplaza la wallet ni la firma.

## Glosario

### ONCHAINID {#onchainid}
Identidad del inversor en la cadena, separada de su wallet. Guarda las llaves y los claims. Si pierde la wallet, la identidad puede pasar a una wallet nueva.

### Claim {#claim}
Sello firmado por un Trusted Issuer. Dice, por ejemplo, que el KYC está aprobado. El inversor lo agrega a su ONCHAINID. El registro lo exige para darlo por verificado.

### Identity Registry {#identity-registry}
Lista de inversores de la plataforma: wallet, ONCHAINID y país. Es común a los fideicomisos que comparten el almacenamiento. Ahí se registra y se da de baja un inversor.

### Compliance {#compliance}
Reglas del token: países permitidos, saldo máximo y tope de inversores. El mint y las transferencias pasan por estas reglas. Cada fideicomiso tiene el suyo.

### TREX Factory {#trex-factory}
Contrato que despliega la suite de un fideicomiso: token, registro, compliance y emisores. Cada despliegue crea un token nuevo.

### Supply {#supply}
Cantidad de tokens emitida y todavía en circulación. Se lee con `totalSupply()`. Crece con el mint y baja con el burn.

### Wei y decimales {#wei-decimales}
El contrato guarda enteros. Con 18 decimales, 1 token son 10^18 unidades mínimas (wei del token). La pantalla muestra esa cifra con 2 decimales y separador de miles. Un mint o una transferencia mal hecha, pasando `1` en vez de 1 token, deja polvo de 1 wei.

## Flujo

1. **KYC.** El inversor pide la verificación. La cola es de toda la plataforma, no de un fideicomiso.
2. **Claim.** La plataforma firma el sello y el inversor lo confirma en su [ONCHAINID](#onchainid).
3. **Registro.** La wallet queda en el [Identity Registry](#identity-registry), con su país. A partir de ahí `isVerified` puede dar verdadero.
4. **Mint.** El agente emite tokens a esa wallet. El [compliance](#compliance) tiene que aceptarlo. Ahí sube la [supply](#supply).
5. **Transferencias.** El inversor mueve tokens solo hacia otra wallet verificada, y solo si las reglas lo permiten.
6. **Distribuciones.** Se toma una foto de los saldos y se reparte el pago en proporción. Cada inversor cobra una vez.

## Antes de desplegar un fideicomiso

- [ ] El nombre y el símbolo no coinciden con un fideicomiso que ya existe.
- [ ] Están definidos los países, el saldo máximo y el tope de inversores del compliance.
- [ ] El Trusted Issuer y el topic de KYC siguen activos.
- [ ] Hay un agente que pueda emitir, congelar y registrar (en Anvil, la cuenta 1).
- [ ] Quien vaya a recibir el primer mint ya está verificado.
- [ ] La supply de partida es cero, o el número que se va a mostrar es el que esperás.
- [ ] La red es la correcta. En desarrollo, Anvil.

<!-- solo-dev -->
## Cuentas de Anvil

Estas direcciones son las cuentas públicas de Anvil. No las uses fuera de esta red.

- **Cuenta 0** `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`. Propietaria. Configura contratos, es dueña de la TREX Factory y despliega fideicomisos.
- **Cuenta 1** `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`. Agente. Emite, congela, pausa, recupera wallets y registra inversores.
- **Cuenta 2** `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC`. Trusted Issuer de la plataforma. Firma los claims de KYC y es la management key de las identidades.
- **Cuentas 3 en adelante.** En Anvil esas cuentas existen. Los inversores de esta app usan la wallet que se crea con su email.
<!-- /solo-dev -->

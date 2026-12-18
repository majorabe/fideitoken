# Demo local de FideiToken

Anvil en `http://127.0.0.1:8545`, la app en `http://localhost:3000` y Mailpit en `http://localhost:2819`.

En este prototipo el servidor firma con las cuentas públicas de Anvil: la 0 despliega, la 1 (`0x70997970C51812dc3A010C7d01b50e0d17dc79C8`) opera como agente y la 2 firma los claims de KYC. El inversor opera con la wallet que se crea con su email. La sesión alcanza para mandar esas transacciones.

## Guion

1. Entrá como administración con `majo@trex.com`. El código llega a Mailpit. La sesión abre `/admin`.
2. Creá un fideicomiso en `/admin/fideicomisos/nuevo`. La serie reutiliza el almacenamiento de identidades de la plataforma.
3. En Roles, revisá que la cuenta 1 sea agente y que el emisor de confianza cubra el topic 1.
4. Salí y entrá como inversor. La cuenta queda en `/cuenta`.
5. Completá la verificación en esa misma pantalla: datos, origen de fondos y las dos caras del documento.
6. Volvé como administración, abrí `/admin/kyc` y aprobá. El sello deja la identidad verificada cuando el inversor confirma el claim desde su cuenta.
7. En el fideicomiso, emití tokens al inversor verificado. En la cadena esa emisión sale de la cuenta 1.
8. Entrá otra vez como inversor y probá un envío: un destino verificado pasa, uno sin KYC se frena, y uno de un país no permitido también.
9. Como administración, en Distribuciones cargá un monto de USDC. El contrato guarda el saldo de ese bloque.
10. Como inversor, en Mis cobros, cobrá la parte. Un segundo cobro no paga de nuevo. Después de cobrar, la lista muestra el monto cobrado.
11. En `/admin/recuperacion` buscá el email, mirá la wallet vieja y confirmá. La cuenta 2 agrega la wallet nueva al ONCHAINID y la cuenta 1 mueve el saldo. El inversor sigue entrando con el mismo email.

## Datos de muestra

`npm run seed:demo` deja dos inversores con wallet: `inversor@trex.com` y `socio@trex.com`. No pisa una wallet que ya exista. El KYC y la emisión siguen el guion de arriba.

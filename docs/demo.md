# Demo local de FideiToken

Anvil en `http://127.0.0.1:8545`, la app en `http://localhost:3000` y Mailpit en `http://localhost:2819`. La cuenta 1 (`0x70997970C51812dc3A010C7d01b50e0d17dc79C8`) firma las acciones de agente. La cuenta dueña de la factory firma los despliegues.

## Guion

1. Entrá como propietaria con `majo@trex.com` y abrí `/propietaria`.
2. Creá una emisión: nombre, símbolo, países, tope por inversor y máximo de inversores. La serie reutiliza el almacenamiento de identidades de la plataforma.
3. En Roles, revisá que la cuenta 1 sea agente, y mirá el emisor de confianza y el topic 1.
4. Salí y entrá como `inversor@trex.com`.
5. Completá el KYC en `/kyc`.
6. Volvé como administración, abrí `/admin/kyc` y aprobá. El sello deja la identidad verificada.
7. En el fideicomiso, pestaña Operaciones, minteá al inversor verificado. La cuenta 1 tiene que ser la que firma.
8. Entrá otra vez como inversor, abrí Cartera y probá un envío: un destino verificado pasa, uno sin KYC se frena, y uno de un país no permitido también.
9. Como administración, en Distribuciones cargá un monto de USDC. El contrato guarda el saldo de ese bloque.
10. Como inversor, en Distribuciones, reclamá la parte. Un segundo reclamo no paga de nuevo.
11. En `/admin/recuperacion` buscá el email, mirá la wallet vieja y confirmá. La cuenta 2 agrega la wallet nueva al ONCHAINID y la cuenta 1 mueve el saldo. El inversor sigue entrando con el mismo email.

## Datos de muestra

`npm run seed:demo` deja dos inversores con wallet de prueba: `inversor@trex.com` y `socio@trex.com`. No pisa una wallet que ya exista. El KYC y el mint siguen el guion de arriba.

# FideiToken

Certificados de participación de un fideicomiso, tokenizados con ERC-3643 (T-REX). El inversor entra con una wallet propia. El KYC queda fuera de la cadena. En la cadena solo entra un sello firmado por la plataforma. Sin ese sello, el token no se mueve.

La arquitectura de trabajo es este recorrido. El detalle, y qué parte ya corre en la prueba local, está en [docs/DECISIONES.md](docs/DECISIONES.md). El estándar está en [docs/GUIA.md](docs/GUIA.md).

![Recorrido del inversor en T-REX: KYC fuera de la cadena, sello e identidad dentro](docs/flujo-trex-inversor.png)

## Fuera de la blockchain

1. **Inversor.** Entra a la plataforma. En producción, con su email.
2. **Wallet embebida.** Se crea sola. La clave es del inversor. En producción ese lugar lo ocupa Privy (u otro adaptador que deje exportar la clave). MetaMask y Rabby quedan para quien ya maneja su cartera.
3. **KYC.** DNI, prueba de vida y origen de fondos se guardan en una base privada de la plataforma. No se suben a la cadena.
4. **La plataforma firma.** Como Trusted Issuer escribe un claim que solo dice «KYC aprobado». La clave que firma no es la cuenta que despliega el token.

## En la blockchain

5. **ONCHAINID.** Una identidad por inversor. Guarda el claim y las claves. No guarda el documento.
6. **Identity Registry.** Ata la wallet a esa identidad. Es la lista de quien puede tener el token.
7. **Token T-REX.** En cada mint y cada transferencia pregunta si el receptor está verificado.
8. **Compliance.** Aplica los límites de la oferta: país, tope de tenencia, cupo de inversores. Si el registro dice que sí y el compliance dice que no, la operación se rechaza igual.
9. **Agente.** Si el inversor pierde la wallet, repite el KYC y un agente mueve el saldo a una wallet nueva de la misma identidad (`recoveryAddress`).

La red de destino es Polygon. En esta prueba la misma suite corre en Anvil.

## Cómo levantarla

Tres terminales, desde la raíz del repo.

```shell
anvil --host 0.0.0.0
```

```shell
forge build
npx ts-node scripts/deploy-local.ts
```

```shell
cd frontend
npm install
npm run dev
```

La web queda en http://localhost:3000. La pantalla de identidad está en `/kyc`.

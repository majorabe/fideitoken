# FideiToken

**Prototipo en desarrollo.** Tokeniza certificados de participación de un fideicomiso con ERC-3643 (T-REX). El inversor entra con su email. El KYC queda fuera de la cadena. En la cadena solo entra un sello firmado por la plataforma. Sin ese sello, el token no se mueve.

Todavía se está trabajando. Lo que ves acá corre en una red local y sirve para recorrer el circuito, no para operar un fideicomiso real.

## Video del recorrido

<video src="https://github.com/majorabe/fideitoken/raw/master/docs/fideitoken.mp4" controls muted playsinline></video>

[Ver el video fideitoken.mp4](https://github.com/majorabe/fideitoken/blob/master/docs/fideitoken.mp4)

## Qué muestra

Un fideicomiso puede representar participaciones con tokens. Cada token pregunta dos cosas antes de moverse: si la persona está verificada y si la operación entra en las reglas de esa emisión.

El recorrido es corto:

1. El inversor entra, carga su verificación y espera la aprobación.
2. La plataforma firma el sello de KYC. El documento no se sube a la cadena.
3. Administración emite los tokens.
4. El inversor ve su parte, puede transferirla si las reglas lo permiten y cobra las rentas.

## El circuito

![Recorrido del inversor: KYC fuera de la cadena, sello e identidad dentro](docs/flujo-trex-inversor.png)

## Estado

| Hoy, en local | Más adelante |
| --- | --- |
| Anvil, SQLite y Mailpit | Polygon, primero Amoy |
| Revisión manual del KYC | Un proveedor de identidad |
| Wallet creada con el email | Wallet embebida del inversor |
| Un botón recorre el circuito | Firmas de producción: wallet, KMS y Safe |

El detalle de lo que ya funciona está en [docs/DECISIONES.md](docs/DECISIONES.md). El camino para completarlo está en [docs/PLAN.md](docs/PLAN.md).

## Cómo levantarlo

Desde la raíz del repo, en Ubuntu. Anvil y la web quedan abiertos. El deploy se corre una vez, con Anvil ya escuchando. Mailpit recibe el código de login.

```shell
sudo service docker start
docker start email-trex || docker run -d --name email-trex --restart unless-stopped -p 1025:1025 -p 2819:8025 axllent/mailpit
```

```shell
anvil --host 0.0.0.0
```

```shell
forge build
npx ts-node scripts/deploy-local.ts
```

```shell
cd frontend
npm run dev
```

La web queda en http://localhost:3000. Los códigos de acceso se leen en http://localhost:2819. Administración entra con `majo@trex.com`. Cualquier otro email abre la cuenta del inversor.

La base local es `frontend/prisma/dev.db` y sobrevive a un corte de luz. La cadena de Anvil no: hay que volver a desplegar.

## Documentación

- [docs/DECISIONES.md](docs/DECISIONES.md): cómo funciona el prototipo hoy
- [docs/GUIA.md](docs/GUIA.md): ERC-3643, contratos y casos
- [docs/PLAN.md](docs/PLAN.md): lo que falta, de Anvil a producción
- [docs/demo.md](docs/demo.md): guion para recorrer la demo
- [Infraestructura de producción FideiToken.md](Infraestructura%20de%20producción%20FideiToken.md): servicios, claves y costos del destino

# Guía de Pruebas Locales - Sistema de Roles T-REX

Este documento explica cómo probar el sistema de roles basado en ERC-3643 T-REX localmente con Anvil y MetaMask.

## Requisitos Previos

- Node.js 18+
- Foundry instalado (`forge`, `anvil`)
- MetaMask extension en el navegador
- Puerto 8545 disponible (Anvil)
- Puerto 3000 disponible (Next.js)

## Arquitectura del Sistema

```
Anvil (Local Blockchain)
  ├── AccessControl (Smart Contract)
  ├── MockUSDC
  ├── DistributionManager
  ├── VestingScheduleManager
  └── InvestmentClassRegistry

MetaMask (Wallet)
  └── Conecta a Anvil

Next.js Frontend
  ├── RoleProvider (Global State)
  ├── useUserRole Hook (Consulta contratos)
  ├── Navbar (Muestra rol actual)
  └── Páginas Protegidas (RoleGuard)
```

## Paso 1: Compilar Contratos

```bash
# En la raíz del proyecto
forge build

# Esto genera los artefactos en out/
```

## Paso 2: Iniciar Anvil en Terminal 1

```bash
# Terminal 1
anvil --host 0.0.0.0

# Salida esperada:
# Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545
# 
# Accounts:
# (0) 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (1000 ETH)
# ...
```

**Nota**: Anvil genera 10 cuentas de prueba por defecto. Usaremos la cuenta #0 como deployer.

## Paso 3: Desplegar Contratos en Terminal 2

```bash
# Terminal 2 - Raíz del proyecto
npx ts-node scripts/deploy-local.ts

# Salida esperada:
# Desplegando FideiToken con AccessControl en Anvil...
# 
# Conectado a Anvil
# Deployer: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
# Balance: 1000.0 ETH
# 
# Desplegando FideiTokenAccessControl...
#    FideiTokenAccessControl: 0x5FbDB2315678afccB5F...
# 
# Desplegando MockUSDC...
#    MockUSDC: 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
# 
# ... (más contratos)
# 
# Direcciones guardadas en:
#    frontend/public/config/contracts.local.json
```

**Nota**: El script automáticamente:
- Despliega AccessControl con cuenta #0 como admin inicial
- Despliega MockUSDC y mintea 1,000,000 USDC para pruebas
- Guarda direcciones en `frontend/public/config/contracts.local.json`

## Paso 4: Iniciar Frontend en Terminal 3

```bash
# Terminal 3
cd frontend
npm install
npm run dev

# Salida esperada:
# ▲ Next.js 14.0.0
# Local:        http://localhost:3000
```

## Paso 5: Configurar MetaMask

### 5a. Agregar Red Anvil a MetaMask

1. Abre MetaMask
2. Click en selector de red (arriba) → "Add Network"
3. Ingresa:
   - **Network Name**: Anvil Local
   - **RPC URL**: http://localhost:8545
   - **Chain ID**: 31337
   - **Currency Symbol**: ETH
4. Guardar

### 5b. Importar Cuentas de Prueba

**Cuenta #0 (Deployer/Owner)** - Tiene rol OWNER
```
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
Address: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
```

**Cuenta #1 (Admin)** - Tiene rol ADMIN después de asignar
```
Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
Address: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
```

**Cuenta #2 (Investor)** - Usuario regular
```
Private Key: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
Address: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
```

Para importar en MetaMask:
1. Click en el icono de cuenta (arriba derecha) → "Import Account"
2. Pega la private key
3. Importar

## Paso 6: Flujos de Prueba

### Flujo 1: Usuario Regular (Sin Rol)

1. Conecta con Cuenta #2 (Investor) en http://localhost:3000
2. Click "Conectar Billetera"
3. Autoriza conexión en MetaMask
4. **Esperado**:
   - Navbar muestra "Usuario" con badge gris
   - Dashboard muestra "Mi Panel de Inversión"
   - Acceso a: /distributions, /vesting, /classes
   - **NO tiene acceso** a /admin (protegido por RoleGuard)

### Flujo 2: Administrador

1. Cambiar en MetaMask a Cuenta #1
2. En otra terminal, desde la raíz del repo, la cuenta #0 otorga ADMIN a la cuenta #1 con `cast`:
   ```bash
   cast send 0x5FbDB2315678afecb367f032d93F642f64180aa3 \
     "grantAdminRole(address,string)" \
     0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
     "Test admin" \
     --rpc-url http://127.0.0.1:8545 \
     --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

   cast call 0x5FbDB2315678afecb367f032d93F642f64180aa3 \
     "isAdmin(address)(bool)" \
     0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
     --rpc-url http://127.0.0.1:8545
   ```
   La llamada de lectura tiene que devolver `true`. Si el deploy no dejó AccessControl en esa dirección, usá la de `frontend/public/config/contracts.local.json`.

3. Refresca http://localhost:3000
4. **Esperado**:
   - Navbar muestra "Administrador" con badge naranja
   - Navbar muestra link "Panel Admin"
   - Dashboard muestra "Panel de Administración" con 4 cards
   - Acceso a: /admin/distributions, /admin/vesting, /admin/classes, /admin/compliance
   - Puede ver pero no ejecutar acciones (backend simulado)

### Flujo 3: Propietario (Owner)

1. Cambiar en MetaMask a Cuenta #0
2. Refresca http://localhost:3000
3. **Esperado**:
   - Navbar muestra "Propietario" con badge rojo
   - Acceso a todas las secciones admin
   - Mayor conjunto de permisos

### Flujo 4: Protección de Rutas

1. Con Cuenta #2 (Investor) conectada
2. Intenta acceder manualmente a: http://localhost:3000/admin
3. **Esperado**:
   - RoleGuard muestra "Acceso Denegado"
   - Mensaje: "Esta sección requiere permisos de Administrador"
   - Botón para volver al inicio

## Paso 7: Verificar Caché y Rol

### Verificar que el Hook useUserRole funciona

1. Abre DevTools (F12)
2. Console tab
3. Busca logs como:
   ```
   ✅ Role loaded for 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC:
   role: USER
   isOwner: false
   isAdmin: false
   ```

### Verificar Caché de 5 Minutos

1. Cambiar el rol en el contrato (si lo haces)
2. Los cambios NO aparecerán inmediatamente (caché)
3. Espera 5 minutos o:
   - Desconecta y reconecta la billetera
   - O usa el botón `refreshRole()` si se agrega a la UI

## Troubleshooting

### MetaMask no detecta red Anvil

- Verifica que Anvil esté corriendo en 8545
- Verifica que el RPC URL sea correcto: `http://localhost:8545`
- Reinicia MetaMask

### Contratos no encontrados

- Ejecuta `forge build` primero
- Verifica que `frontend/public/config/contracts.local.json` existe
- Recarga la página

### RoleGuard muestra error de "No roles"

- Verifica que la cuenta tenga rol asignado en AccessControl
- Los roles se asignan en el contrato (ver Flujo 2)
- Por defecto, todas las cuentas son USER (rol 0)

### Next.js Frontend no inicia

```bash
cd frontend
npm install  # Reinstala dependencias
npm run dev  # Reinicia
```

## Estructura de Carpetas después del Deploy

```
FideiToken/
├── contracts/
│   ├── AccessControl.sol (Nuevo)
│   ├── Token.sol
│   └── ...
├── out/
│   ├── AccessControl.sol/
│   ├── MockUSDC.sol/
│   └── ...
├── scripts/
│   └── deploy-local.ts (Actualizado)
├── frontend/
│   ├── public/
│   │   └── config/
│   │       └── contracts.local.json (Generado)
│   ├── src/
│   │   ├── app/
│   │   │   ├── admin/
│   │   │   ├── distributions/
│   │   │   ├── vesting/
│   │   │   ├── classes/
│   │   │   ├── layout.tsx (Con RoleProvider)
│   │   │   └── not-found.tsx
│   │   ├── components/
│   │   │   ├── Navbar.tsx
│   │   │   ├── RoleGuard.tsx
│   │   │   └── Dashboard.tsx
│   │   ├── hooks/
│   │   │   └── useUserRole.ts (Nuevo)
│   │   ├── contexts/
│   │   │   └── RoleContext.tsx (Nuevo)
│   │   ├── types/
│   │   │   └── roles.ts (Nuevo)
│   │   └── ...
│   └── ...
└── ...
```

## Próximos Pasos

1. **Polygon Amoy Testnet**:
   ```bash
   # Después de confirmar localmente, desplega a testnet:
   forge script scripts/Deploy.s.sol --rpc-url $AMOY_RPC --broadcast
   ```

2. **Integración con Distribuciones**:
   - Implementar lógica de distribuciones pro-rata
   - Integrar MockUSDC con distribuciones
   - Implementar reclamaciones

3. **Pruebas Automatizadas**:
   - Escribir tests para RoleGuard
   - Escribir tests para useUserRole hook
   - Verificar que los permisos se aplican correctamente

## Contacto y Soporte

Para problemas o preguntas sobre el sistema de roles T-REX:
- Revisa el código en `contracts/AccessControl.sol`
- Revisa los tipos en `frontend/src/types/roles.ts`
- Revisa la documentación de ERC-3643: https://erc3643.org

---

**Creado**: Diciembre 2024
**Versión**: 1.0
**Estado**: Sistema de roles funcional, listo para pruebas locales

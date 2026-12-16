# Pasos para Probar el Sistema de Roles T-REX Localmente

## Estado Actual
- ✅ Anvil corriendo en http://localhost:8545
- ✅ Contratos desplegados
- ✅ Next.js frontend en http://localhost:3000
- ✅ RoleProvider y Navbar integrados

## Lo que Deberías Ver en http://localhost:3000

### ANTES de conectar billetera:
```
┌─────────────────────────────────────────┐
│          NAVBAR CON BOTONES             │
│  - Logo "FT FideiToken"                 │
│  - Botón "Agregar Red Anvil"            │
│  - Botón "Conectar Billetera"           │
└─────────────────────────────────────────┘

DASHBOARD:
- Título: "Bienvenido a FideiToken"
- Tarjeta grande: "🔐 Conecta tu Billetera"
- Texto: "Conecta MetaMask para acceder..."
- Botón: "Conectar MetaMask"
```

### DESPUÉS de conectar billetera (SIN rol):
```
┌─────────────────────────────────────────┐
│   NAVBAR CON ROL Y DIRECCIÓN            │
│  - Badge: "Usuario" (gris)              │
│  - Dirección truncada: "0xf39F...2266"  │
│  - Botón: "Desconectar"                 │
└─────────────────────────────────────────┘

DASHBOARD - 3 TARJETAS DE ESTADO:
├─ Cuenta
│  ├─ Dirección: 0xf39Fd6e...
│  ├─ Saldo (ETH): 10000
│  └─ Rol: Usuario
├─ Red
│  ├─ Estado: Anvil Local
│  └─ ID de Cadena: 31337
└─ Estado
   ├─ Conectado ✓
   ├─ Proveedor Activo ✓
   └─ Contratos Cargados ✓

DASHBOARD - MI PANEL DE INVERSIÓN (3 cards):
├─ Distribuciones
│  └─ "Ver y reclamar distribuciones"
├─ Cronograma de Desbloqueo
│  └─ "Seguir progreso de desbloqueo"
└─ Clases de Inversión
   └─ "Explorar clases disponibles"

CONTRATOS DESPLEGADOS (mostrado debajo):
├─ AccessControl: 0x5FbDB...
├─ MockUSDC: 0xe7f1...
├─ DistributionManager: 0x9fE4...
├─ VestingScheduleManager: 0xCf7E...
└─ InvestmentClassRegistry: 0xDc64...
```

### COMO ADMIN/OWNER:
```
┌─────────────────────────────────────────┐
│   NAVBAR CON ADMIN                      │
│  - Badge: "Propietario" (rojo)          │
│  - Dirección: (tu dirección)            │
│  - Botón: "Panel Admin" ← NUEVO         │
│  - Botón: "Desconectar"                 │
└─────────────────────────────────────────┘

DASHBOARD - PANEL DE ADMINISTRACIÓN (4 cards):
├─ Gestionar Distribuciones
│  └─ "Crear distribuciones"
├─ Gestionar Desbloqueos
│  └─ "Configurar vesting"
├─ Gestionar Clases
│  └─ "Administrar clases"
└─ Cumplimiento
   └─ "Reglas normativas"
```

## Pasos de Testing

### 1️⃣ PRIMERA VEZ - Agregar Red Anvil a MetaMask

1. Abre MetaMask
2. Click en "Network" (selector de red arriba)
3. Click en "Add Network"
4. Completa:
   ```
   Network name: Anvil Local
   RPC URL: http://localhost:8545
   Chain ID: 31337
   Currency symbol: ETH
   ```
5. Click "Save"

### 2️⃣ IMPORTAR CUENTAS DE PRUEBA

**Opción A: Importar todas las 3 cuentas**
- Click en icono de cuenta (arriba derecha)
- Click "Import Account"
- Pega estas private keys (sin el 0x):

**Cuenta #0 (OWNER/ADMIN):**
```
ac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

**Cuenta #1 (Futuro Admin):**
```
59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```

**Cuenta #2 (Investor/User):**
```
5de4111afa1a4b94908f83103db1fb1da02efccf412770c1a6dd10bfe5a40908
```

### 3️⃣ PRUEBA #1: Usuario Regular

1. En MetaMask, selecciona Cuenta #2 (Investor)
2. Ve a http://localhost:3000
3. Haz clic en "Conectar Billetera"
4. Autoriza en MetaMask

**✅ Deberías ver:**
- Badge "Usuario" (gris) en Navbar
- Sección "Mi Panel de Inversión" con 3 cards
- **NO deberías ver** botón "Panel Admin"

**Prueba de Acceso Protegido:**
- Intenta ir a http://localhost:3000/admin
- Deberías ver: "Acceso Denegado - Esta sección requiere permisos de Administrador"

### 4️⃣ PRUEBA #2: Owner

1. En MetaMask, cambia a Cuenta #0 (Owner)
2. Refresca http://localhost:3000
3. Autoriza nuevamente si es necesario

**✅ Deberías ver:**
- Badge "Propietario" (rojo) en Navbar
- Botón "Panel Admin" ← **NUEVO**
- Sección "Panel de Administración" con 4 cards
- Acceso a /admin/distributions, /admin/vesting, /admin/classes, /admin/compliance

### 5️⃣ PRUEBA #3: Cambiar entre Cuentas

1. En MetaMask, cambia entre Cuenta #0, #1 y #2
2. Refresca la página cada vez
3. Observa cómo cambia:
   - El badge de rol
   - El contenido del Dashboard
   - La presencia del botón "Panel Admin"

## Verificar Que Todo Funciona

### DevTools (F12)
1. Abre DevTools (F12)
2. Ve a tab "Console"
3. Busca un log como este:
```
✅ Role loaded for 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC:
role: USER
isOwner: false
isAdmin: false
```

### Errors Comunes

#### "No se ve nada diferente"
- Presiona F5 (refresco completo)
- En MetaMask: desconecta y reconecta
- Cierra DevTools y reabre

#### "Error: RoleProvider not found"
- El Navbar requiere estar dentro de RoleProvider
- Verifica que http://localhost:3000 carga sin errores en console

#### "Button says 'Conectar' pero no funciona"
- Asegúrate de que MetaMask está instalado
- Asegúrate de que Anvil está corriendo (http://localhost:8545)
- Verifica que agregaste la red Anvil a MetaMask

#### "No me deja ir a /admin"
- RoleGuard está funcionando correctamente
- Solo OWNER y ADMIN pueden acceder
- Usa Cuenta #0 para testing

## URLs Útiles

| Página | URL | Requerimientos |
|--------|-----|---|
| Home | http://localhost:3000 | Ninguno |
| Dashboard | http://localhost:3000 | Billetera conectada |
| Distribuciones | http://localhost:3000/distributions | Billetera conectada |
| Vesting | http://localhost:3000/vesting | Billetera conectada |
| Admin Panel | http://localhost:3000/admin | OWNER o ADMIN |
| Admin Distribuciones | http://localhost:3000/admin/distributions | OWNER o ADMIN |
| 404 Test | http://localhost:3000/invalid-page | Ninguno |

## Verificación Final

Cuando hayas probado todo, deberías poder confirmar:

✅ Navbar se actualiza con rol
✅ Dashboard muestra diferentes contenido por rol
✅ Rutas /admin están protegidas
✅ Puedes cambiar entre cuentas
✅ Roles se cargan correctamente
✅ No hay errores en console

## Próximos Pasos

Después de verificar que todo funciona:

1. **Implementar lógica de Distribuciones** (crear distribuciones)
2. **Implementar lógica de Vesting** (crear cronogramas)
3. **Integrar MockUSDC** (reclamaciones)
4. **Deploy a Polygon Amoy** (testnet)

---

**Estado**: Sistema de roles funcional ✅
**Última actualización**: Diciembre 16, 2024

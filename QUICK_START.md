# FideiToken - Quick Start Guide

Get FideiToken running locally in minutes.

## One-Time Setup

```bash
# Install frontend dependencies
cd frontend
npm install
cd ..
```

## Run Local Stack (3 Terminals)

### Terminal 1 - Anvil Local Node
```bash
anvil --host 0.0.0.0
```

**Output should show**: Chain 31337, listening on 0.0.0.0:8545

### Terminal 2 - Deploy Contracts
```bash
npx ts-node scripts/deploy-local.ts
```

**Output should show**: All 4 contracts deployed with addresses saved

### Terminal 3 - Frontend Dev Server
```bash
cd frontend
npm run dev
```

**Output should show**: http://localhost:3000

## Browser Setup

1. **Open**: http://localhost:3000
2. **Click**: "Connect Wallet"
3. **Click**: "Add Anvil Network" (if needed)
4. **Import Account** (optional, for testing):
   - Private Key: `0xac0974bec39a17e36ba4a6b4d238ff944bacb476c55263f41aed8cbc6e9bd862`
   - Now you have 10,000 test ETH

## You're Ready!

✓ Dashboard connected to Anvil
✓ All contracts deployed
✓ Ready to test distributions, vesting, etc.

## Useful Commands

```bash
# Check if ports are in use
lsof -i :8545    # Anvil
lsof -i :3000    # Frontend

# Kill a process using port
kill -9 $(lsof -t -i :8545)
kill -9 $(lsof -t -i :3000)

# Type checking
cd frontend && npm run typecheck

# Build for production
npm run build
```

## Common Issues

| Issue | Solution |
|-------|----------|
| "Cannot connect to localhost:8545" | Check Anvil is running in Terminal 1 |
| "MetaMask not installed" | Install from https://metamask.io |
| "Wrong network" | Add Anvil network (Chain ID: 31337) or click "Add Anvil Network" button |
| "Port already in use" | Kill process: `lsof -ti:8545 \| xargs kill -9` |
| "Contract addresses not loading" | Verify deploy script completed, restart dev server |

## Next Steps

- Test distributions
- Test vesting claims
- Verify admin functions
- Then deploy to Polygon Amoy testnet (Etapa 7)

## Full Documentation

- **Frontend**: See `frontend/README.md`
- **Local Dev**: See `ETAPA6_LOCAL_DEVELOPMENT.md`
- **Contract Docs**: See `docs/`

---

**Etapa 6**: Local Development - Ready ✓

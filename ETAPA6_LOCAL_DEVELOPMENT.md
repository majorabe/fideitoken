# Etapa 6: Local Development with Anvil

Complete guide for running FideiToken locally with Anvil and testing the full stack.

## Overview

Etapa 6 consists of:
1. **Anvil Local Node**: Ethereum test network on your machine
2. **Contract Deployment**: Automated deployment of all smart contracts
3. **Next.js Frontend**: Browser-based GUI for contract interaction
4. **Local Testing**: Full end-to-end testing before testnet deployment

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     LOCAL DEVELOPMENT STACK                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Terminal 1          Terminal 2           Terminal 3  Browser   │
│  ┌─────────┐        ┌──────────┐         ┌────────┐  ┌──────┐ │
│  │  Anvil  │        │ Deploy   │         │ Next.js│  │Chrome│ │
│  │ :8545   │◄───────┤  Script  │◄────────┤ :3000 │◄─┤      │ │
│  │         │        │  (ts-node)        │        │  │Masm  │ │
│  │         │        └──────────┘         │        │  │      │ │
│  │ 10 Accs │                            │  Dash  │  └──────┘ │
│  │ 10kETH  │                            │  Admin │            │
│  │ 31337   │                            │ Claims │            │
│  │         │                            │Vesting │            │
│  └─────────┘                            │        │            │
│       │                                  │        │            │
│       │ http://localhost:8545            │        │            │
│       └──────────────────────────────────┤        │            │
│                                          │        │            │
│  Contracts (Deployed to Anvil):         │        │            │
│  • MockUSDC (1M minted)                 │        │            │
│  • DistributionManager                  │        │            │
│  • VestingScheduleManager               │        │            │
│  • InvestmentClassRegistry              │        │            │
│                                          └────────┘            │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Prerequisites

- **Node.js**: 18 or higher
- **npm**: 8 or higher
- **Git**: For version control
- **MetaMask**: Browser extension for Web3 interaction
- **Foundry**: For contract compilation (already installed from Etapa 1-5)

Check versions:
```bash
node --version    # Should be v18+
npm --version     # Should be 8+
forge --version   # Should be 0.2.0+
```

## Step 1: Install Frontend Dependencies

```bash
cd frontend
npm install
```

This installs all required packages:
- Next.js 14
- React 18
- ethers.js v6
- Tailwind CSS
- TypeScript
- And other dependencies

## Step 2: Terminal 1 - Start Anvil Local Node

Open **Terminal 1** and run:

```bash
anvil --host 0.0.0.0
```

Expected output:
```
                 _   _
                (_) | |
   __ _ _ __   ___ _| | __
  / _` | '_ \ / __| | |/ /
 | (_| | | | | (__| |   <
  \__,_|_| |_|\___|_|_|\_\

Version: 0.2.0
Chain 31337

listening on 0.0.0.0:8545
```

**Important**: This terminal must stay running. The local blockchain is active while this is running.

### Anvil Default Accounts

Anvil provides 10 test accounts with 10,000 ETH each:

```
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb476c55263f41aed8cbc6e9bd862
```

Add these to MetaMask later for testing.

## Step 3: Terminal 2 - Deploy Contracts

Open **Terminal 2** in the project root and run:

```bash
npx ts-node scripts/deploy-local.ts
```

Expected output:
```
╔═══════════════════════════════════════════════════════╗
║          Deploying to Anvil Local Node               ║
║              Chain ID: 31337                         ║
╚═══════════════════════════════════════════════════════╝

Deploying contracts...

✅ MockUSDC deployed to: 0x...
   - Minted 1,000,000 USDC to deployer
✅ DistributionManager deployed to: 0x...
✅ VestingScheduleManager deployed to: 0x...
✅ InvestmentClassRegistry deployed to: 0x...

Addresses saved to: frontend/src/config/contracts.local.json

🎉 All contracts deployed successfully!

Next steps:
1. Open http://localhost:3000 in your browser
2. Click "Connect Wallet" button
3. Select Anvil network in MetaMask
4. Start interacting with contracts
```

The script:
- Connects to Anvil on `http://localhost:8545`
- Deploys MockUSDC with 1M tokens minted
- Deploys all distribution, vesting, and class management contracts
- Saves contract addresses to `frontend/src/config/contracts.local.json`
- Provides next steps for browser interaction

## Step 4: Terminal 3 - Start Frontend Dev Server

Open **Terminal 3** and run:

```bash
cd frontend
npm run dev
```

Expected output:
```
  ▲ Next.js 14.0.0
  - Local:        http://localhost:3000
  - Environments: .env.local

✓ Ready in 2.5s
```

The frontend is now available at `http://localhost:3000`.

## Step 5: Browser Setup

### 5.1 Open Application

Open your browser and navigate to: `http://localhost:3000`

You should see the FideiToken Dashboard with:
- "Connect Wallet" button
- Contract addresses (not yet loaded)
- Feature cards for Distributions, Vesting, etc.

### 5.2 Install MetaMask (if not already installed)

1. If you don't have MetaMask, install it: https://metamask.io
2. Create a new wallet or import existing one
3. Set a password

### 5.3 Connect MetaMask

1. Click the "Connect Wallet" button on the dashboard
2. MetaMask will request permission to connect
3. Click "Connect" to approve

### 5.4 Add Anvil Network to MetaMask

After connecting, you may see a warning about the wrong network. Click "Add Anvil Network to MetaMask" or manually add it:

1. Click the network selector (top left of MetaMask)
2. Click "Add network"
3. Fill in the details:
   - **Network name**: Anvil Local
   - **RPC URL**: http://localhost:8545
   - **Chain ID**: 31337
   - **Currency symbol**: ETH
4. Click "Save"

### 5.5 Import Anvil Account

For testing, import an Anvil account with 10,000 ETH:

1. In MetaMask, click "Import Account"
2. Select "Private Key"
3. Use this private key (DO NOT USE IN PRODUCTION):
   ```
   0xac0974bec39a17e36ba4a6b4d238ff944bacb476c55263f41aed8cbc6e9bd862
   ```
4. Click "Import"

You now have an account with 10,000 ETH for testing!

## Testing the Application

### Test 1: View Dashboard

✓ Dashboard shows connected account
✓ Balance displays 10,000 ETH
✓ Network shows "Anvil Local (31337)"
✓ Contract addresses are displayed

### Test 2: Create Distribution (Admin)

Navigate to **Admin Interface** (if implemented):

1. Click "Create Distribution"
2. Fill in details:
   - Name: "Test Distribution"
   - Amount: 1000 USDC
   - Tokens: Select Senior class
3. Click "Create Distribution"
4. Transaction should succeed

### Test 3: Claim Distribution (Investor)

Navigate to **Distribution Claims**:

1. See created distribution
2. Display pro-rata share
3. Click "Claim Distribution"
4. Transaction should succeed

### Test 4: View Vesting Status

Navigate to **Vesting Status**:

1. Display vesting schedule
2. Show locked vs unlocked tokens
3. Display progress percentage

## File Structure Created

```
FideiToken/
├── frontend/                          # NEW: Next.js frontend
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx            # Root layout
│   │   │   ├── page.tsx              # Home page
│   │   │   ├── globals.css           # Global styles
│   │   │   └── [page]/               # Additional pages (placeholder)
│   │   ├── components/
│   │   │   ├── Dashboard.tsx         # Main dashboard
│   │   │   ├── DistributionClaims.tsx # Investor interface
│   │   │   ├── AdminDistributions.tsx # Admin interface
│   │   │   └── VestingStatus.tsx     # Vesting viewer
│   │   ├── hooks/
│   │   │   └── useWeb3.ts            # Web3 connection hook
│   │   ├── types/
│   │   │   └── contracts.ts          # Contract TypeScript interfaces
│   │   ├── utils/
│   │   │   └── formatting.ts         # Formatting utilities
│   │   └── config/
│   │       └── contracts.local.json  # GENERATED: Contract addresses
│   ├── package.json                  # NPM dependencies
│   ├── tsconfig.json                 # TypeScript config
│   ├── next.config.js                # Next.js config
│   ├── tailwind.config.ts            # Tailwind CSS config
│   ├── postcss.config.js             # PostCSS config
│   ├── .env.example                  # Example environment variables
│   └── README.md                     # Frontend documentation
├── scripts/
│   └── deploy-local.ts               # ETAPA 6: Deployment script
├── ETAPA6_LOCAL_DEVELOPMENT.md       # THIS FILE
└── [other files from Etapas 1-5]
```

## Troubleshooting

### Issue: "Cannot connect to localhost:8545"

**Solution**:
- Check Anvil is running in Terminal 1
- Verify URL is `http://localhost:8545` (not `https`)
- Check firewall isn't blocking port 8545

### Issue: "MetaMask not installed"

**Solution**:
- Install MetaMask: https://metamask.io
- Refresh the page after installation
- Make sure you're on a supported browser (Chrome, Firefox, Edge, Safari)

### Issue: "Wrong network" warning

**Solution**:
- Click "Add Anvil Network to MetaMask" on dashboard
- Or manually add with Chain ID 31337
- Select Anvil network in MetaMask dropdown

### Issue: "Contract addresses not loading"

**Solution**:
- Check deployment script completed successfully
- Verify `frontend/src/config/contracts.local.json` exists
- Check file contains all 4 contract addresses
- Restart dev server: `npm run dev`

### Issue: "Transaction failed"

**Solution**:
- Check account has ETH for gas (should be 10,000)
- Verify contract is in correct state (distribution must be ACTIVE to claim)
- Check transaction details in MetaMask for error message

### Issue: "Port 3000 already in use"

**Solution**:
```bash
# Kill process using port 3000
lsof -ti:3000 | xargs kill -9

# Or use a different port
npm run dev -- -p 3001
```

## Next Steps

After successful local testing:

1. **Document Results**: Write test results and observations
2. **Fix Issues**: Address any bugs found during testing
3. **Optimize Performance**: Profile and optimize frontend
4. **Prepare for Testnet**:
   - Configure Polygon Amoy RPC
   - Create testnet deployment script
   - Update environment variables
5. **Deploy to Testnet**: Run on Polygon Amoy for public testing

## Testnet Configuration (Etapa 7)

After successful local testing, configure for **Polygon Amoy Testnet**:

### Update Environment Variables

```bash
# .env.local
NEXT_PUBLIC_CHAIN_ID=80002
NEXT_PUBLIC_RPC_URL=https://rpc-amoy.polygon.technology
```

### Add Testnet Faucet

Get test MATIC tokens:
1. Visit: https://faucet.polygon.technology
2. Select "Polygon Amoy"
3. Enter your wallet address
4. Receive test tokens

### Deploy to Testnet

```bash
npx ts-node scripts/deploy-amoy.ts
```

## Development Tips

### Restart Anvil Without Losing Data

Anvil state persists between deployments within the same process. To reset:
1. Stop Anvil (Ctrl+C in Terminal 1)
2. Start Anvil again: `anvil --host 0.0.0.0`
3. Redeploy contracts: `npx ts-node scripts/deploy-local.ts`

### View Anvil Account Details

All Anvil accounts and their balances are listed when Anvil starts:
```
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb476c55263f41aed8cbc6e9bd862
```

Use these in MetaMask for testing.

### Monitor Frontend Logs

Check browser console (F12) and terminal for helpful debug messages:
- Web3 connection status
- Contract loading
- Transaction confirmations

### Monitor Contract Calls

Anvil logs all transactions. Watch Terminal 1 to see:
- Contract deployments
- Function calls
- Transaction hash
- Gas used

## Performance Notes

### Local Development (Anvil)
- **Block time**: Near instant
- **Gas cost**: Negligible (1 wei)
- **Network latency**: None
- **Perfect for**: Development and testing

### Testnet (Polygon Amoy)
- **Block time**: ~2 seconds
- **Gas cost**: ~0.001-0.01 MATIC per transaction
- **Network latency**: 1-3 seconds
- **Perfect for**: Public testing and verification

### Mainnet (Polygon)
- **Block time**: ~2 seconds
- **Gas cost**: Variable (usually 0.1-1 MATIC)
- **Network latency**: 1-3 seconds
- **Perfect for**: Production usage

## Security Reminders

⚠️ **FOR LOCAL DEVELOPMENT ONLY**:
- Private keys shown in Anvil output are publicly known
- Never use test private keys on mainnet
- Never commit `.env.local` to git

✓ **For Production**:
- Use hardware wallet (Ledger, Trezor)
- Never expose private keys
- Use environment variables for secrets
- Audit contracts before mainnet deployment

## Resources

- [Anvil Documentation](https://book.getfoundry.sh/anvil/)
- [MetaMask Developer Docs](https://docs.metamask.io)
- [Next.js Documentation](https://nextjs.org/docs)
- [ethers.js v6](https://docs.ethers.org/v6/)
- [Polygon Amoy Testnet](https://polygon.technology/developers)
- [Tailwind CSS](https://tailwindcss.com)

## Support

For issues or questions:
1. Check the **Troubleshooting** section above
2. Review **frontend/README.md**
3. Check browser console for errors (F12)
4. Watch Anvil terminal for contract errors

---

**Status**: Etapa 6 - Local Development Environment Ready ✓

**Next**: Etapa 7 - Polygon Amoy Testnet Deployment

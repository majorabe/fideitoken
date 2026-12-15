# FideiToken Frontend

Browser-based interface for interacting with FideiToken ERC-3643 security token smart contracts.

## Overview

This is a Next.js 14 frontend that provides:

- **Dashboard**: View wallet status, network information, and contract addresses
- **Distribution Claims**: Investors can view and claim pro-rata token distributions
- **Admin Interface**: Create and manage token distributions
- **Vesting Tracking**: Monitor vesting schedules and token unlock progress

## Prerequisites

- Node.js 18+
- npm or yarn
- MetaMask browser extension
- Anvil local node running (or access to Polygon Amoy testnet)

## Quick Start

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment

Create a `.env.local` file (or use the defaults for local development):

```bash
cp .env.example .env.local
```

For local Anvil development (default):
```
NEXT_PUBLIC_CHAIN_ID=31337
NEXT_PUBLIC_RPC_URL=http://localhost:8545
```

For Polygon Amoy testnet:
```
NEXT_PUBLIC_CHAIN_ID=80002
NEXT_PUBLIC_RPC_URL=https://rpc-amoy.polygon.technology
```

### 3. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Local Development Setup

Complete setup with Anvil for local testing:

### Terminal 1 - Start Anvil Local Node

```bash
anvil --host 0.0.0.0
```

This starts a local Ethereum node on `http://localhost:8545` with chain ID `31337`.

### Terminal 2 - Deploy Contracts

```bash
cd ..  # Go back to project root
npx ts-node scripts/deploy-local.ts
```

This will:
- Deploy all contracts to Anvil
- Mint 1,000,000 USDC to the deployer account
- Save contract addresses to `frontend/src/config/contracts.local.json`

### Terminal 3 - Start Frontend

```bash
cd frontend
npm run dev
```

### Browser - Connect MetaMask

1. Open `http://localhost:3000`
2. Install MetaMask if needed: https://metamask.io
3. Click "Connect Wallet" button
4. MetaMask will request connection approval
5. Click "Add Anvil Network" to add the local network to MetaMask:
   - Network Name: `Anvil Local`
   - RPC URL: `http://localhost:8545`
   - Chain ID: `31337`
   - Currency: `ETH`

## Project Structure

```
frontend/
├── src/
│   ├── app/              # Next.js app router (pages/layouts)
│   ├── components/       # React components
│   ├── hooks/           # Custom React hooks (useWeb3)
│   ├── types/           # TypeScript interfaces for contracts
│   ├── utils/           # Utility functions (formatting, etc)
│   └── config/          # Configuration files
├── public/              # Static assets
├── package.json         # Dependencies
├── tsconfig.json        # TypeScript config
├── next.config.js       # Next.js config
├── tailwind.config.ts   # Tailwind CSS config
└── postcss.config.js    # PostCSS config
```

## Component Overview

### Dashboard (`src/components/Dashboard.tsx`)

Main landing page showing:
- Wallet connection status
- Account balance and address
- Current network information
- Deployed contract addresses
- Navigation to other features

### Distribution Claims (`src/components/DistributionClaims.tsx`)

Investor interface for:
- Viewing all active distributions
- Checking pro-rata claim amounts
- Claiming distributions
- Viewing claim history

### Admin Distributions (`src/components/AdminDistributions.tsx`)

Admin interface for:
- Creating new distributions
- Setting total amounts and tokens
- Starting/completing distributions
- Viewing distribution status and remaining amounts

### Vesting Status (`src/components/VestingStatus.tsx`)

Display vesting information:
- Total vesting allocation
- Locked vs unlocked tokens
- Unlock progress percentage
- Timeline to full unlock
- Support for LINEAR, CLIFF, and GRADUATED schedules

## Web3 Integration

### useWeb3 Hook (`src/hooks/useWeb3.ts`)

Custom hook providing:
- MetaMask connection management
- Ethereum provider and signer
- Contract address loading
- Network switching to Anvil
- User state management

Usage:
```typescript
import { useWeb3 } from "@/hooks/useWeb3";

export function MyComponent() {
  const { user, provider, signer, contracts, connectWallet } = useWeb3();

  if (!user.isConnected) {
    return <button onClick={connectWallet}>Connect</button>;
  }

  return <div>Connected: {user.address}</div>;
}
```

## Contract Integration

Contract types and interfaces are defined in `src/types/contracts.ts`:

- **MockUSDC**: Mock USDC token for testing
- **DistributionManager**: Create and manage distributions
- **VestingScheduleManager**: Manage vesting schedules
- **InvestmentClassRegistry**: Manage investment classes

Contract addresses are loaded from:
- Local: `src/config/contracts.local.json` (after deployment)
- Testnet: Environment variables or deployment output

## Available Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run TypeScript type checking
npm run typecheck

# Run ESLint
npm run lint
```

## Testing Locally

### Setup Test Data

After deploying contracts and starting the frontend:

1. Create a test distribution:
   - Use Admin interface
   - Set name: "Test Distribution"
   - Set amount: 1000 USDC
   - Select Senior class tokens

2. Start the distribution:
   - Set claim duration: 7 days
   - Distribution goes to ACTIVE state

3. Claim as investor:
   - Navigate to Distribution Claims
   - See pro-rata share calculation
   - Click "Claim Distribution"

### Common Issues

**MetaMask connection refused:**
- Check that Anvil is running on `localhost:8545`
- Make sure MetaMask is set to the Anvil network

**Contract addresses not loading:**
- Verify deployment script completed successfully
- Check `frontend/src/config/contracts.local.json` exists
- Restart dev server if file was created after startup

**Transactions failing:**
- Check account has ETH for gas (Anvil default accounts have 10,000 ETH)
- Verify contract addresses are correct
- Check contract state (distribution must be ACTIVE to claim)

## Testnet Deployment

### Configure for Polygon Amoy

1. Update environment variables:
```
NEXT_PUBLIC_CHAIN_ID=80002
NEXT_PUBLIC_RPC_URL=https://rpc-amoy.polygon.technology
```

2. Update contract addresses in `frontend/src/config/contracts.amoy.json`:
```json
{
  "contracts": {
    "mockUSDC": "0x...",
    "distributionManager": "0x...",
    "vestingScheduleManager": "0x...",
    "investmentClassRegistry": "0x..."
  }
}
```

3. Update `src/hooks/useWeb3.ts` to load testnet addresses:
```typescript
const response = await fetch(`/config/contracts.${process.env.NEXT_PUBLIC_CHAIN_ID}.json`);
```

4. Update next.config.js:
```javascript
env: {
  NEXT_PUBLIC_CHAIN_ID: process.env.NEXT_PUBLIC_CHAIN_ID || "80002",
  NEXT_PUBLIC_RPC_URL: process.env.NEXT_PUBLIC_RPC_URL || "https://rpc-amoy.polygon.technology",
}
```

5. Test with MetaMask connected to Polygon Amoy

## Styling

This project uses **Tailwind CSS** for styling with a dark theme optimized for blockchain applications.

- Tailwind config: `tailwind.config.ts`
- Global styles: `src/app/globals.css`
- Component styles: Inline Tailwind classes

Color scheme:
- Background: Slate 900-800
- Borders: Slate 600
- Text: White with slate grays
- Accents: Blue, Green, Orange, Purple

## Type Safety

Full TypeScript support with strict mode enabled:
- Contract interfaces in `src/types/contracts.ts`
- Component prop types
- Hook return types
- API response types

Run type checking:
```bash
npm run typecheck
```

## Performance

- Next.js 14 with App Router
- Server-side rendering where possible
- Client-side state management with React hooks
- Tailwind CSS for optimized styling
- Code splitting for components

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Any browser supporting MetaMask

## Security Considerations

- Private keys never sent to frontend
- MetaMask handles all signing
- No hardcoded contract addresses
- Environment-based configuration
- HTTPS recommended for production

## Troubleshooting

### "MetaMask not installed"
- Install MetaMask: https://metamask.io
- Refresh the page after installation

### "Failed to connect"
- Check MetaMask is unlocked
- Verify Anvil is running
- Try disconnecting and reconnecting

### "Contract not found"
- Verify deployment script ran successfully
- Check contract addresses in `src/config/contracts.local.json`
- Redeploy if needed

### "Provider not ready"
- Wait for page to fully load
- Check browser console for errors
- Refresh and try again

## Contributing

When adding new features:
1. Create new components in `src/components/`
2. Add types to `src/types/contracts.ts`
3. Use the `useWeb3` hook for contract interactions
4. Test locally with Anvil before deploying to testnet

## Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com)
- [ethers.js v6](https://docs.ethers.org/v6/)
- [MetaMask Developer Docs](https://docs.metamask.io)
- [ERC-3643 Standard](https://github.com/ERC-3643)
- [Polygon Amoy Testnet](https://polygon.technology/developers)

## License

MIT

# TestCoin (TST)

Educational ERC-20 token on Polygon for learning smart contract development.

## Quick Start

```bash
# Install dependencies
npm install

# Run tests
npm test

# Deploy to local network
npm run node          # Terminal 1
npm run deploy:local  # Terminal 2
```

## Setup

1. Copy environment file:
   ```bash
   cp .env.example .env
   ```

2. Add your configuration to `.env`:
   - `PRIVATE_KEY` - Wallet private key (for deployment)
   - `POLYGONSCAN_API_KEY` - For contract verification

## Deployment

### Testnet (Mumbai)
```bash
npm run deploy:mumbai
```

### Mainnet (Polygon)
```bash
npm run deploy:polygon
```

### Verify Contract
```bash
npx hardhat verify --network polygon <CONTRACT_ADDRESS>
```

## Contract Features

- **Burnable** - Reduce supply by burning tokens
- **Pausable** - Emergency stop for all transfers
- **Taxes** - 1% buy / 2% sell (adjustable, max 10%)
- **Limits** - Max transaction 1%, max wallet 2% (disabled by default)
- **Blacklist** - Block specific addresses
- **Exemptions** - Exclude addresses from taxes/limits

## Post-Deployment Setup

After deploying:

1. **Add Liquidity** on Uniswap V3
2. **Set Pair Address**:
   ```javascript
   await token.setPair("0x...pool_address");
   ```
3. **Enable Limits** (optional):
   ```javascript
   await token.setLimitsEnabled(true);
   ```

## Owner Functions

```javascript
// Taxes
await token.setTaxes(100, 200);        // 1% buy, 2% sell
await token.withdrawTaxes();            // Collect accumulated taxes

// Limits
await token.setLimits(maxTx, maxWallet);
await token.setLimitsEnabled(true);

// Access Control
await token.setExempt(address, true);
await token.setBlacklisted(address, true);

// Emergency
await token.pause();
await token.unpause();

// Decentralize
await token.renounceOwnership();        // Permanent!
```

## Testing

```bash
npm test
```

## License

MIT

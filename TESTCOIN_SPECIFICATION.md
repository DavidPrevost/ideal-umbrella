# TestCoin (TST) - Token Specification

## Project Overview

**Purpose:** Educational project to learn cryptocurrency token development, smart contract mechanics, and DeFi concepts.

**Intent:** This is a personal learning exercise with no commercial purpose, no marketing, and no expectation of profit. The token will be deployed, tested, and allowed to expire naturally.

---

## Token Specification

| Property | Value |
|----------|-------|
| Name | TestCoin |
| Symbol | TST |
| Decimals | 18 |
| Total Supply | 1,000,000,000 (1 billion) |
| Blockchain | Polygon (MATIC) |
| Standard | ERC-20 |

---

## Tokenomics

### Initial Distribution

| Allocation | Percentage | Tokens | Purpose |
|------------|------------|--------|---------|
| Deployer Wallet | 90% | 900,000,000 | Testing, experimentation, eventual burn |
| Liquidity Pool | 10% | 100,000,000 | Enable DEX trading |

### Supply Mechanics

- **Fixed Supply:** No minting after deployment
- **Deflationary:** Burn capability enabled
- **No Inflation:** Cannot create new tokens

---

## Features & Mechanics

### Core ERC-20
- Standard transfer, approve, transferFrom functions
- 18 decimal places for precision

### Burn Capability
- Any holder can burn their own tokens
- Permanently reduces total supply
- Deflationary pressure mechanism

### Pause Functionality
- Owner can pause all transfers in emergency
- Safety mechanism for critical issues
- Can be unpaused by owner

### Ownership Model
- Single owner (deployer initially)
- Ownership can be transferred
- Ownership can be permanently renounced (decentralization)

### Transaction Limits
| Limit Type | Default | Range | Purpose |
|------------|---------|-------|---------|
| Max Transaction | 1% (10M) | 0.1% - 5% | Prevent large dumps |
| Max Wallet | 2% (20M) | 0.5% - 5% | Prevent whale accumulation |

**Exemptions:**
- Owner wallet: Exempt from all limits
- Exempt addresses: Configurable list (for testing, liquidity, etc.)

### Trading Taxes
| Tax Type | Buy | Sell | Purpose |
|----------|-----|------|---------|
| Development | 1% | 2% | Collected to owner wallet |

**Tax Rules:**
- Maximum cap: 10% (cannot be set higher)
- Owner exempt: No tax on owner transactions
- Liquidity pair exempt: No tax on liquidity operations
- Adjustable: Owner can modify rates within cap

### Blacklist
- Owner can block specific addresses from trading
- Security feature for compromised wallets or bad actors
- Address can be removed from blacklist

---

## Security Considerations

### Smart Contract Security
- Use OpenZeppelin audited base contracts
- No proxy/upgrade pattern (immutable code = trust)
- Reentrancy guards on all external calls
- Integer overflow protection (Solidity 0.8+)

### Owner Powers (Centralization Risks)
The owner has significant control. This is acceptable for a learning project but would be concerns for a real token:

| Power | Risk | Mitigation |
|-------|------|------------|
| Pause trading | Can freeze all transfers | Renounce ownership when done testing |
| Adjust taxes | Can increase fees | Hard cap at 10% in contract |
| Adjust limits | Can restrict trading | Minimum limits enforced |
| Blacklist | Can block addresses | Document legitimate use only |

### Recommended End State
After testing is complete:
1. Set taxes to 0%
2. Remove all limits (or set very high)
3. Clear blacklist
4. Renounce ownership permanently

---

## Guiding Principles

### 1. Transparency
- All contract code will be verified and public
- No hidden functions or backdoors
- Clear documentation of all features

### 2. Education First
- Every feature exists for learning purposes
- No features designed to extract value from users
- Code will be commented for understanding

### 3. No False Promises
- No marketing or promotion
- No claims of value or returns
- No roadmap or future development promises

### 4. Minimal Financial Risk
- Low liquidity investment (~$10-20)
- No presale or ICO
- No external funding

### 5. Clean Termination
- Plan to renounce ownership after testing
- Allow natural expiration
- No rug pull or sudden liquidity removal

---

## Technical Architecture

### Development Stack
- **Language:** Solidity ^0.8.20
- **Framework:** Hardhat
- **Libraries:** OpenZeppelin Contracts
- **Testing:** Hardhat + Chai
- **Network:** Polygon Mainnet

### Contract Structure
```
TestCoin.sol
├── ERC20 (OpenZeppelin)
├── ERC20Burnable (OpenZeppelin)
├── Pausable (OpenZeppelin)
├── Ownable (OpenZeppelin)
└── Custom Logic
    ├── Tax system
    ├── Limit system
    ├── Exemption management
    └── Blacklist management
```

### Key Functions

**Owner Functions:**
- `setTaxes(uint256 buyTax, uint256 sellTax)` - Adjust tax rates
- `setLimits(uint256 maxTx, uint256 maxWallet)` - Adjust limits
- `setExempt(address account, bool exempt)` - Manage exemptions
- `setBlacklist(address account, bool blacklisted)` - Manage blacklist
- `pause()` / `unpause()` - Emergency controls
- `renounceOwnership()` - Permanent decentralization

**Public Functions:**
- `burn(uint256 amount)` - Burn own tokens
- Standard ERC-20 functions

### Gas Optimization
- Efficient storage patterns
- Minimal external calls
- Batch operations where possible

---

## Deployment Plan

### Phase 1: Development
1. Set up Hardhat project
2. Write contract code
3. Write comprehensive tests
4. Test on local network

### Phase 2: Testnet
1. Deploy to Polygon Mumbai testnet
2. Test all functions
3. Verify contract on PolygonScan
4. Test DEX interaction (testnet Uniswap fork)

### Phase 3: Mainnet
1. Deploy to Polygon mainnet
2. Verify contract on PolygonScan
3. Add initial liquidity to QuickSwap or Uniswap
4. Test live trading

### Phase 4: Experimentation
1. Test all owner functions
2. Experiment with limits and taxes
3. Test burn mechanics
4. Practice blacklist/exemption management

### Phase 5: Termination
1. Remove taxes (set to 0)
2. Remove limits
3. Clear blacklist
4. Renounce ownership
5. Document learnings

---

## Estimated Costs

| Item | Estimated Cost (USD) |
|------|---------------------|
| Contract deployment | $2-5 |
| Contract verification | Free |
| Initial liquidity | $10-20 |
| Test transactions | $1-2 |
| **Total** | **~$15-30** |

*Costs in MATIC at current gas prices. Actual costs may vary.*

---

## Legal Disclaimer

This token is created purely for educational purposes. It is not:
- An investment opportunity
- A security or financial instrument
- Intended for commercial use
- Marketed or promoted in any way

The creator makes no promises regarding value, returns, or future development. Users interact with this token at their own risk.

---

## Next Steps

1. ✅ Complete specification document
2. ⏳ Set up development environment
3. ⏳ Write smart contract
4. ⏳ Write tests
5. ⏳ Deploy to testnet
6. ⏳ Deploy to mainnet
7. ⏳ Add liquidity
8. ⏳ Test and experiment

---

*Document created: 2024*
*Last updated: Initial version*

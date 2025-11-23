// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title TestCoin (TST)
 * @dev Educational ERC-20 token with taxes, limits, and controls
 * @notice This token is for learning purposes only
 */
contract TestCoin is ERC20, ERC20Burnable, Pausable, Ownable {
    // Tax configuration
    uint256 public buyTax = 100;      // 1% (basis points)
    uint256 public sellTax = 200;     // 2% (basis points)
    uint256 public constant MAX_TAX = 1000; // 10% maximum

    // Limit configuration
    uint256 public maxTransactionAmount;
    uint256 public maxWalletAmount;
    bool public limitsEnabled = false;

    // DEX pair address for detecting buys/sells
    address public uniswapPair;

    // Exemptions and blacklist
    mapping(address => bool) public isExempt;
    mapping(address => bool) public isBlacklisted;

    // Events
    event TaxesUpdated(uint256 buyTax, uint256 sellTax);
    event LimitsUpdated(uint256 maxTx, uint256 maxWallet);
    event LimitsToggled(bool enabled);
    event ExemptionSet(address indexed account, bool exempt);
    event BlacklistSet(address indexed account, bool blacklisted);
    event PairSet(address indexed pair);
    event TaxesWithdrawn(address indexed to, uint256 amount);

    constructor() ERC20("TestCoin", "TST") Ownable(msg.sender) {
        uint256 totalSupply = 1_000_000_000 * 10**decimals(); // 1 billion

        // Set default limits (1% max tx, 2% max wallet)
        maxTransactionAmount = totalSupply / 100;     // 1%
        maxWalletAmount = (totalSupply * 2) / 100;    // 2%

        // Owner is exempt by default
        isExempt[msg.sender] = true;

        // Mint total supply to deployer
        _mint(msg.sender, totalSupply);
    }

    /**
     * @dev Override transfer to include taxes, limits, and blacklist checks
     */
    function _update(
        address from,
        address to,
        uint256 amount
    ) internal virtual override {
        // Check pause state
        require(!paused() || from == owner() || to == owner(), "Token transfers paused");

        // Check blacklist
        require(!isBlacklisted[from], "Sender is blacklisted");
        require(!isBlacklisted[to], "Recipient is blacklisted");

        // Skip checks for minting/burning or exempt addresses
        if (from == address(0) || to == address(0) || isExempt[from] || isExempt[to]) {
            super._update(from, to, amount);
            return;
        }

        // Apply limits if enabled
        if (limitsEnabled) {
            require(amount <= maxTransactionAmount, "Exceeds max transaction");

            // Check max wallet (skip for sells to pair)
            if (to != uniswapPair) {
                require(balanceOf(to) + amount <= maxWalletAmount, "Exceeds max wallet");
            }
        }

        // Calculate and apply taxes
        uint256 taxAmount = 0;

        if (uniswapPair != address(0)) {
            if (from == uniswapPair) {
                // Buy transaction
                taxAmount = (amount * buyTax) / 10000;
            } else if (to == uniswapPair) {
                // Sell transaction
                taxAmount = (amount * sellTax) / 10000;
            }
        }

        if (taxAmount > 0) {
            // Send tax to contract
            super._update(from, address(this), taxAmount);
            amount -= taxAmount;
        }

        super._update(from, to, amount);
    }

    // ============ Owner Functions ============

    /**
     * @dev Set tax rates (in basis points, 100 = 1%)
     */
    function setTaxes(uint256 _buyTax, uint256 _sellTax) external onlyOwner {
        require(_buyTax <= MAX_TAX, "Buy tax too high");
        require(_sellTax <= MAX_TAX, "Sell tax too high");

        buyTax = _buyTax;
        sellTax = _sellTax;

        emit TaxesUpdated(_buyTax, _sellTax);
    }

    /**
     * @dev Set transaction and wallet limits
     */
    function setLimits(uint256 _maxTx, uint256 _maxWallet) external onlyOwner {
        uint256 supply = totalSupply();

        // Minimum 0.1% of supply
        require(_maxTx >= supply / 1000, "Max tx too low");
        require(_maxWallet >= supply / 1000, "Max wallet too low");

        maxTransactionAmount = _maxTx;
        maxWalletAmount = _maxWallet;

        emit LimitsUpdated(_maxTx, _maxWallet);
    }

    /**
     * @dev Enable or disable limits
     */
    function setLimitsEnabled(bool _enabled) external onlyOwner {
        limitsEnabled = _enabled;
        emit LimitsToggled(_enabled);
    }

    /**
     * @dev Set exemption status for an address
     */
    function setExempt(address account, bool exempt) external onlyOwner {
        isExempt[account] = exempt;
        emit ExemptionSet(account, exempt);
    }

    /**
     * @dev Set blacklist status for an address
     */
    function setBlacklisted(address account, bool blacklisted) external onlyOwner {
        require(account != owner(), "Cannot blacklist owner");
        isBlacklisted[account] = blacklisted;
        emit BlacklistSet(account, blacklisted);
    }

    /**
     * @dev Set the Uniswap pair address for tax detection
     */
    function setPair(address _pair) external onlyOwner {
        uniswapPair = _pair;
        isExempt[_pair] = true; // Pair is exempt from wallet limits
        emit PairSet(_pair);
    }

    /**
     * @dev Withdraw accumulated taxes to owner
     */
    function withdrawTaxes() external onlyOwner {
        uint256 balance = balanceOf(address(this));
        require(balance > 0, "No taxes to withdraw");

        _transfer(address(this), owner(), balance);
        emit TaxesWithdrawn(owner(), balance);
    }

    /**
     * @dev Pause all transfers (emergency)
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Unpause transfers
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    // ============ View Functions ============

    /**
     * @dev Get current tax rates
     */
    function getTaxes() external view returns (uint256 _buyTax, uint256 _sellTax) {
        return (buyTax, sellTax);
    }

    /**
     * @dev Get current limits
     */
    function getLimits() external view returns (uint256 _maxTx, uint256 _maxWallet, bool _enabled) {
        return (maxTransactionAmount, maxWalletAmount, limitsEnabled);
    }

    /**
     * @dev Get accumulated taxes in contract
     */
    function pendingTaxes() external view returns (uint256) {
        return balanceOf(address(this));
    }
}

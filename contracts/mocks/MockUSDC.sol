// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockUSDC
 * @dev Mock USDC token for testing FideiToken distributions
 *
 * This contract simulates USDC behavior for testing purposes.
 * In production, real USDC would be used (0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48).
 *
 * Features:
 * - ERC-20 standard token (18 decimals)
 * - Mintable for testing
 * - Burnable for testing
 * - Owner-controlled (for testing setup)
 *
 * Usage in Etapa 5:
 * - Fund DistributionManager with MockUSDC
 * - Investors claim USDC through distributions
 * - Each distribution pool holds MockUSDC
 */
contract MockUSDC is ERC20, Ownable {

    // ===== CONSTANTS =====
    uint8 constant DECIMALS = 6; // USDC uses 6 decimals (not 18)

    // ===== EVENTS =====
    event MockUSDCMinted(address indexed to, uint256 amount);
    event MockUSDCBurned(address indexed from, uint256 amount);

    // ===== INITIALIZATION =====

    constructor() ERC20("Mock USDC", "USDC") {
        // No initial supply - mint via owner calls
    }

    // ===== OVERRIDE decimals() =====

    /**
     * @dev Returns 6 decimals (like real USDC, not 18 like default ERC-20)
     */
    function decimals() public pure override returns (uint8) {
        return DECIMALS;
    }

    // ===== MINTING =====

    /**
     * @dev Mint tokens - only owner can call
     * Used during DistributionManager setup
     *
     * @param to Address to mint to
     * @param amount Amount to mint (in wei, 6 decimals)
     */
    function mint(address to, uint256 amount) public onlyOwner {
        require(to != address(0), "MockUSDC: cannot mint to zero address");
        require(amount > 0, "MockUSDC: amount must be > 0");

        _mint(to, amount);
        emit MockUSDCMinted(to, amount);
    }

    /**
     * @dev Mint batch tokens for multiple addresses
     *
     * @param recipients Array of recipient addresses
     * @param amounts Array of amounts to mint (must match recipients length)
     */
    function mintBatch(address[] calldata recipients, uint256[] calldata amounts)
        public
        onlyOwner
    {
        require(
            recipients.length == amounts.length,
            "MockUSDC: recipients and amounts length mismatch"
        );

        for (uint256 i = 0; i < recipients.length; i++) {
            mint(recipients[i], amounts[i]);
        }
    }

    // ===== BURNING =====

    /**
     * @dev Burn tokens from caller
     *
     * @param amount Amount to burn
     */
    function burn(uint256 amount) public {
        _burn(msg.sender, amount);
        emit MockUSDCBurned(msg.sender, amount);
    }

    /**
     * @dev Burn tokens from another address (approval required)
     *
     * @param from Address to burn from
     * @param amount Amount to burn
     */
    function burnFrom(address from, uint256 amount) public {
        uint256 currentAllowance = allowance(from, msg.sender);
        require(
            currentAllowance >= amount,
            "MockUSDC: insufficient allowance"
        );

        _approve(from, msg.sender, currentAllowance - amount);
        _burn(from, amount);
        emit MockUSDCBurned(from, amount);
    }

    // ===== UTILITY FUNCTIONS =====

    /**
     * @dev Convert from USDC amount to wei (multiply by 10^6)
     * Example: 100 USDC = 100 * 1e6 = 100000000
     *
     * @param usdcAmount Amount in USDC
     * @return Amount in wei (smallest unit)
     */
    function toWei(uint256 usdcAmount) public pure returns (uint256) {
        return usdcAmount * (10 ** DECIMALS);
    }

    /**
     * @dev Convert from wei to USDC amount (divide by 10^6)
     * Example: 100000000 wei = 100000000 / 1e6 = 100 USDC
     *
     * @param weiAmount Amount in wei
     * @return Amount in USDC
     */
    function fromWei(uint256 weiAmount) public pure returns (uint256) {
        return weiAmount / (10 ** DECIMALS);
    }

    /**
     * @dev Get total supply in USDC (not wei)
     */
    function totalSupplyUSDC() public view returns (uint256) {
        return fromWei(totalSupply());
    }

    /**
     * @dev Get balance in USDC (not wei)
     */
    function balanceOfUSDC(address account) public view returns (uint256) {
        return fromWei(balanceOf(account));
    }
}

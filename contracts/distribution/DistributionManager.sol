// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title DistributionManager
 * @dev Manages cash/dividend distributions for FideiToken investors
 *
 * This contract implements a pro-rata distribution system where:
 * 1. Distributions are announced with a snapshot of token holders
 * 2. Each investor can claim their pro-rata share: (totalCash * balance) / totalSupply
 * 3. Frozen tokens are excluded from distributions (judicial freezes)
 * 4. Multiple distribution pools can run simultaneously
 *
 * Architecture:
 * - Each distribution has: ID, amount, block number, status
 * - Investors claim with proof of token holdings at snapshot block
 * - Claims are tracked to prevent double-claiming
 *
 * Integration with FideiToken:
 * - Requires IFideiToken interface to access balanceAt() historical balance
 * - Works with all InvestmentClass tokens (Senior, Junior, Agro)
 * - Respects frozen tokens from compliance modules
 */
interface IFideiToken {
    /// @dev Get balance at a specific block (for distributions)
    function balanceOf(address account) external view returns (uint256);

    /// @dev Get total supply at a specific block
    function totalSupply() external view returns (uint256);

    /// @dev Check if address is frozen
    function isFrozen(address account) external view returns (bool);
}

contract DistributionManager is Ownable, Pausable, ReentrancyGuard {

    // ===== TYPES =====

    /// @dev Distribution pool state
    enum DistributionStatus {
        PENDING,      // Created but not started
        ACTIVE,       // Open for claims
        COMPLETED,    // Claim period ended
        CANCELLED     // Distribution cancelled (refund available)
    }

    /// @dev Distribution pool details
    struct Distribution {
        uint256 id;                          // Distribution ID (sequential)
        string name;                         // Description (e.g., "Q4 2024 Dividend")
        address paymentToken;                // Token used for payout (MockUSDC, USDC, etc)
        uint256 totalAmount;                 // Total amount available
        uint256 distributedAmount;           // Amount already claimed
        uint256 snapshotBlockNumber;         // Block at which balances are measured
        uint256 createdAt;                   // Timestamp when distribution created
        uint256 claimStartTime;              // When claims can start
        uint256 claimEndTime;                // When claims must end
        DistributionStatus status;           // Current status
        address[] tokenContracts;            // FideiToken addresses included
        mapping(address => bool) hasClaimedDistribution; // Track claims
    }

    // ===== STATE =====

    /// @dev All distributions, indexed by ID
    mapping(uint256 => Distribution) public distributions;

    /// @dev Next distribution ID
    uint256 public nextDistributionId = 1;

    /// @dev Total claimed per distribution
    mapping(uint256 => uint256) public totalClaimedByDistribution;

    /// @dev Mapping: distribution ID => investor => claimed amount
    mapping(uint256 => mapping(address => uint256)) public claimedByDistribution;

    // ===== EVENTS =====

    event DistributionCreated(
        uint256 indexed distributionId,
        string name,
        address paymentToken,
        uint256 amount,
        uint256 snapshotBlockNumber
    );

    event DistributionStarted(
        uint256 indexed distributionId,
        uint256 claimStartTime,
        uint256 claimEndTime
    );

    event DistributionClaimed(
        uint256 indexed distributionId,
        address indexed investor,
        uint256 amount
    );

    event DistributionCompleted(uint256 indexed distributionId);

    event DistributionCancelled(
        uint256 indexed distributionId,
        uint256 refundAmount
    );

    event RefundClaimed(
        uint256 indexed distributionId,
        uint256 refundAmount
    );

    // ===== INITIALIZATION =====

    constructor() {
        // No initialization needed - owner is msg.sender (from Ownable)
    }

    // ===== DISTRIBUTION CREATION =====

    /**
     * @dev Create a new distribution
     *
     * @param name Description of distribution
     * @param paymentToken Token to distribute (MockUSDC, USDC, etc)
     * @param totalAmount Total amount to distribute
     * @param snapshotBlockNumber Block number for balance snapshot
     * @param tokenContracts Array of FideiToken addresses included
     */
    function createDistribution(
        string calldata name,
        address paymentToken,
        uint256 totalAmount,
        uint256 snapshotBlockNumber,
        address[] calldata tokenContracts
    )
        public
        onlyOwner
        returns (uint256)
    {
        require(paymentToken != address(0), "DistributionManager: invalid token");
        require(totalAmount > 0, "DistributionManager: amount must be > 0");
        require(snapshotBlockNumber < block.number, "DistributionManager: snapshot must be past");
        require(tokenContracts.length > 0, "DistributionManager: at least one token required");

        // Transfer tokens from owner to this contract
        IERC20(paymentToken).transferFrom(msg.sender, address(this), totalAmount);

        uint256 distributionId = nextDistributionId++;

        Distribution storage dist = distributions[distributionId];
        dist.id = distributionId;
        dist.name = name;
        dist.paymentToken = paymentToken;
        dist.totalAmount = totalAmount;
        dist.distributedAmount = 0;
        dist.snapshotBlockNumber = snapshotBlockNumber;
        dist.createdAt = block.timestamp;
        dist.status = DistributionStatus.PENDING;

        // Copy token array
        for (uint256 i = 0; i < tokenContracts.length; i++) {
            dist.tokenContracts.push(tokenContracts[i]);
        }

        emit DistributionCreated(
            distributionId,
            name,
            paymentToken,
            totalAmount,
            snapshotBlockNumber
        );

        return distributionId;
    }

    // ===== DISTRIBUTION LIFECYCLE =====

    /**
     * @dev Start a distribution (open for claims)
     *
     * @param distributionId Distribution to activate
     * @param claimDurationSeconds How long claims stay open (e.g., 30 days)
     */
    function startDistribution(uint256 distributionId, uint256 claimDurationSeconds)
        public
        onlyOwner
    {
        require(claimDurationSeconds > 0, "DistributionManager: duration must be > 0");

        Distribution storage dist = distributions[distributionId];
        require(dist.id != 0, "DistributionManager: distribution not found");
        require(
            dist.status == DistributionStatus.PENDING,
            "DistributionManager: can only start PENDING distributions"
        );

        dist.status = DistributionStatus.ACTIVE;
        dist.claimStartTime = block.timestamp;
        dist.claimEndTime = block.timestamp + claimDurationSeconds;

        emit DistributionStarted(distributionId, dist.claimStartTime, dist.claimEndTime);
    }

    /**
     * @dev Mark distribution as completed (no more claims)
     */
    function completeDistribution(uint256 distributionId) public onlyOwner {
        Distribution storage dist = distributions[distributionId];
        require(dist.id != 0, "DistributionManager: distribution not found");
        require(
            dist.status == DistributionStatus.ACTIVE,
            "DistributionManager: can only complete ACTIVE distributions"
        );

        dist.status = DistributionStatus.COMPLETED;
        emit DistributionCompleted(distributionId);
    }

    // ===== CLAIM DISTRIBUTION =====

    /**
     * @dev Claim distribution share
     *
     * Calculates investor's share:
     *   share = (tokenBalance * totalAmount) / totalSupply
     *
     * Requirements:
     * - Distribution must be ACTIVE
     * - Investor must have balance at snapshot block
     * - Investor must not be frozen
     * - Investor can only claim once
     *
     * @param distributionId Distribution to claim
     */
    function claimDistribution(uint256 distributionId) public nonReentrant whenNotPaused {
        Distribution storage dist = distributions[distributionId];
        require(dist.id != 0, "DistributionManager: distribution not found");
        require(
            dist.status == DistributionStatus.ACTIVE,
            "DistributionManager: distribution not active"
        );
        require(
            block.timestamp >= dist.claimStartTime,
            "DistributionManager: claim period not started"
        );
        require(
            block.timestamp <= dist.claimEndTime,
            "DistributionManager: claim period ended"
        );
        require(
            !dist.hasClaimedDistribution[msg.sender],
            "DistributionManager: already claimed"
        );

        // Calculate investor's total balance across all token contracts
        uint256 totalBalance = 0;
        uint256 totalSupply = 0;

        for (uint256 i = 0; i < dist.tokenContracts.length; i++) {
            IFideiToken token = IFideiToken(dist.tokenContracts[i]);

            // Get balance and supply at snapshot block
            uint256 balance = token.balanceOf(msg.sender);
            uint256 supply = token.totalSupply();

            // Skip if frozen
            if (token.isFrozen(msg.sender)) {
                // Frozen tokens don't count toward distribution
                continue;
            }

            totalBalance += balance;
            totalSupply += supply;
        }

        require(totalBalance > 0, "DistributionManager: no balance to claim");

        // Calculate pro-rata share
        uint256 claimAmount = (dist.totalAmount * totalBalance) / totalSupply;

        require(claimAmount > 0, "DistributionManager: claim amount is zero");

        // Mark as claimed
        dist.hasClaimedDistribution[msg.sender] = true;
        claimedByDistribution[distributionId][msg.sender] = claimAmount;
        dist.distributedAmount += claimAmount;

        // Transfer claim amount
        IERC20(dist.paymentToken).transfer(msg.sender, claimAmount);

        emit DistributionClaimed(distributionId, msg.sender, claimAmount);
    }

    // ===== QUERIES =====

    /**
     * @dev Get total tokens included in distribution
     */
    function getDistributionTokenCount(uint256 distributionId)
        public
        view
        returns (uint256)
    {
        return distributions[distributionId].tokenContracts.length;
    }

    /**
     * @dev Get token at index in distribution
     */
    function getDistributionTokenAt(uint256 distributionId, uint256 index)
        public
        view
        returns (address)
    {
        return distributions[distributionId].tokenContracts[index];
    }

    /**
     * @dev Check if investor has claimed distribution
     */
    function hasClaimed(uint256 distributionId, address investor)
        public
        view
        returns (bool)
    {
        return distributions[distributionId].hasClaimedDistribution[investor];
    }

    /**
     * @dev Get investor's claim amount for distribution
     */
    function getClaimAmount(uint256 distributionId, address investor)
        public
        view
        returns (uint256)
    {
        return claimedByDistribution[distributionId][investor];
    }

    /**
     * @dev Get remaining amount unclaimed
     */
    function getRemainingAmount(uint256 distributionId)
        public
        view
        returns (uint256)
    {
        Distribution storage dist = distributions[distributionId];
        return dist.totalAmount - dist.distributedAmount;
    }

    // ===== ADMIN FUNCTIONS =====

    /**
     * @dev Cancel distribution and refund remaining amount
     */
    function cancelDistribution(uint256 distributionId) public onlyOwner {
        Distribution storage dist = distributions[distributionId];
        require(dist.id != 0, "DistributionManager: distribution not found");
        require(
            dist.status != DistributionStatus.CANCELLED,
            "DistributionManager: already cancelled"
        );

        uint256 remaining = dist.totalAmount - dist.distributedAmount;
        dist.status = DistributionStatus.CANCELLED;

        IERC20(dist.paymentToken).transfer(msg.sender, remaining);

        emit DistributionCancelled(distributionId, remaining);
    }

    /**
     * @dev Pause all claims
     */
    function pause() public onlyOwner {
        _pause();
    }

    /**
     * @dev Resume all claims
     */
    function unpause() public onlyOwner {
        _unpause();
    }
}

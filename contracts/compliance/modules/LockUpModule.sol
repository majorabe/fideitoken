// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "@erc3643org/erc-3643/contracts/compliance/modular/modules/AbstractModuleUpgradeable.sol";

/**
 * @title LockUpModule
 * @dev Compliance module that enforces transfer lock periods for token holders.
 *
 * This module allows token issuers to freeze transfers for specific holders during
 * a designated lock period. Common use cases:
 * - Vesting schedules (employees can't sell for 1 year)
 * - Lock-up periods (early investors locked for 6 months)
 * - Judicial freezes (compliance/regulatory holds)
 *
 * Key Features:
 * - Set lock periods per holder
 * - Flexible lock start/end timestamps
 * - Can freeze partial amounts (amount locked vs. free to transfer)
 * - Removal of locks automatically after expiry
 * - Per-compliance independent lock lists
 *
 * Example Flow:
 *   - Ana receives tokens on 2026-01-01
 *   - Lock added: locked until 2026-07-01, 500 tokens locked
 *   - Ana can transfer 500 tokens freely
 *   - But cannot transfer more than 500 until lock expires
 *   - 2026-07-01: Lock expires, all tokens fully transferrable
 */
contract LockUpModule is AbstractModuleUpgradeable {

    // ===== STRUCTURES =====

    /// @dev Lock information for a specific holder
    struct Lock {
        uint256 lockedAmount;      // Amount of tokens that cannot be transferred
        uint256 lockEndTime;       // Unix timestamp when lock expires
        bool isActive;             // Whether this lock is currently active
    }

    // ===== EVENTS (custom to this module) =====
    event LockCreated(
        address indexed compliance,
        address indexed holder,
        uint256 lockedAmount,
        uint256 lockEndTime
    );
    event LockRemoved(
        address indexed compliance,
        address indexed holder
    );
    event LockExpired(
        address indexed compliance,
        address indexed holder,
        uint256 lockedAmount
    );

    // ===== STATE =====

    /// @dev Maps compliance → holder address → lock details
    mapping(address => mapping(address => Lock)) private _locks;

    /// @dev Token balance tracking for each compliance (needed for lock calculations)
    mapping(address => mapping(address => uint256)) private _balances;

    // ===== INITIALIZATION =====

    /**
     * @dev Initialize the module (UUPS pattern)
     */
    function initialize() public initializer {
        // No parameters needed
    }

    // ===== LOCK MANAGEMENT =====

    /**
     * @dev Create or update a lock for a holder
     *
     * @param _compliance Address of ModularCompliance
     * @param _holder Address of token holder to lock
     * @param _lockedAmount Amount of tokens that cannot be transferred
     * @param _lockDurationSeconds Duration of lock in seconds
     */
    function addLock(
        address _compliance,
        address _holder,
        uint256 _lockedAmount,
        uint256 _lockDurationSeconds
    )
        external
    {
        require(_holder != address(0), "LockUpModule: invalid holder");
        require(_lockedAmount > 0, "LockUpModule: locked amount must be > 0");
        require(
            _lockDurationSeconds > 0,
            "LockUpModule: lock duration must be > 0"
        );

        uint256 lockEndTime = block.timestamp + _lockDurationSeconds;

        _locks[_compliance][_holder] = Lock({
            lockedAmount: _lockedAmount,
            lockEndTime: lockEndTime,
            isActive: true
        });

        emit LockCreated(_compliance, _holder, _lockedAmount, lockEndTime);
    }

    /**
     * @dev Remove lock for a holder (before expiration)
     * Used for administrative unlock
     *
     * @param _compliance Address of ModularCompliance
     * @param _holder Address to unlock
     */
    function removeLock(address _compliance, address _holder)
        external
    {
        require(
            _locks[_compliance][_holder].isActive,
            "LockUpModule: no active lock"
        );

        _locks[_compliance][_holder].isActive = false;
        emit LockRemoved(_compliance, _holder);
    }

    /**
     * @dev Get lock information for a holder
     */
    function getLock(address _compliance, address _holder)
        external
        view
        returns (uint256 lockedAmount, uint256 lockEndTime, bool isActive)
    {
        Lock storage lock = _locks[_compliance][_holder];
        return (lock.lockedAmount, lock.lockEndTime, lock.isActive);
    }

    /**
     * @dev Get amount currently locked for a holder
     * Returns 0 if lock has expired
     */
    function getLockedAmount(address _compliance, address _holder)
        external
        view
        returns (uint256)
    {
        Lock storage lock = _locks[_compliance][_holder];

        // Lock expired or inactive
        if (!lock.isActive || block.timestamp >= lock.lockEndTime) {
            return 0;
        }

        return lock.lockedAmount;
    }

    // ===== IModule IMPLEMENTATION (remaining 5 required functions) =====
    // Note: bindCompliance, unbindCompliance, isComplianceBound are inherited from AbstractModuleUpgradeable

    /**
     * @dev Checks whether compliance is suitable to bind to the module
     */
    function canComplianceBind(address _compliance)
        external
        view
        override
        returns (bool)
    {
        // Any compliance can bind to this module
        return true;
    }

    /**
     * @dev Getter for module plug & play status
     */
    function isPlugAndPlay()
        external
        pure
        override
        returns (bool)
    {
        // This module is plug & play
        return true;
    }

    /**
     * @dev CHECK if transfer is allowed (READ-ONLY phase)
     *
     * Returns false if:
     *   1. Holder has active lock, AND
     *   2. Transfer amount would exceed free balance (amount not locked)
     *
     * Example:
     *   - Holder has 1000 tokens
     *   - Lock: 500 locked until tomorrow
     *   - Free to transfer: 500 tokens
     *   - Transfer 600 → DENIED (exceeds free amount)
     *   - Transfer 400 → ALLOWED
     *
     * @param _from Sender
     * @param _to Recipient (not used in this check)
     * @param _value Amount attempting to transfer
     * @param _compliance Address of ModularCompliance
     * @return true if transfer is allowed
     */
    function moduleCheck(
        address _from,
        address _to,
        uint256 _value,
        address _compliance
    )
        external
        view
        override
        returns (bool)
    {
        Lock storage lock = _locks[_compliance][_from];

        // No active lock - always allow
        if (!lock.isActive) {
            return true;
        }

        // Lock has expired - allow transfer
        if (block.timestamp >= lock.lockEndTime) {
            return true;
        }

        // Lock is active - check if amount being transferred exceeds free balance
        uint256 balance = _balances[_compliance][_from];
        uint256 freeAmount = balance > lock.lockedAmount
            ? balance - lock.lockedAmount
            : 0;

        return _value <= freeAmount;
    }

    /**
     * @dev Execute on successful transfer (STATE UPDATE phase)
     * Update balance tracking
     *
     * @param _from Sender
     * @param _to Recipient
     * @param _value Amount transferred
     */
    function moduleTransferAction(
        address _from,
        address _to,
        uint256 _value
    )
        external
        override
    {
        address _compliance = msg.sender; // Compliance contract calls this

        // Decrease sender balance
        _balances[_compliance][_from] -= _value;
        // Increase recipient balance
        _balances[_compliance][_to] += _value;

        // Check if sender's lock has expired and should be removed
        Lock storage fromLock = _locks[_compliance][_from];
        if (
            fromLock.isActive &&
            block.timestamp >= fromLock.lockEndTime
        ) {
            fromLock.isActive = false;
            emit LockExpired(_compliance, _from, fromLock.lockedAmount);
        }
    }

    /**
     * @dev Execute on successful mint (STATE UPDATE phase)
     * Update balance tracking
     *
     * @param _to Recipient
     * @param _value Amount minted
     */
    function moduleMintAction(
        address _to,
        uint256 _value
    )
        external
        override
    {
        address _compliance = msg.sender; // Compliance contract calls this
        // Increase recipient balance
        _balances[_compliance][_to] += _value;
    }

    /**
     * @dev Execute on successful burn (STATE UPDATE phase)
     * Update balance tracking
     *
     * @param _from Address burning tokens
     * @param _value Amount burned
     */
    function moduleBurnAction(
        address _from,
        uint256 _value
    )
        external
        override
    {
        address _compliance = msg.sender; // Compliance contract calls this

        // Decrease sender balance
        _balances[_compliance][_from] -= _value;

        // If burn makes balance less than locked amount,
        // reduce locked amount proportionally
        Lock storage lock = _locks[_compliance][_from];
        if (lock.isActive && lock.lockedAmount > 0) {
            uint256 balance = _balances[_compliance][_from];
            if (lock.lockedAmount > balance) {
                lock.lockedAmount = balance;
            }
        }
    }

    /**
     * @dev Module name identifier
     */
    function name()
        external
        pure
        override
        returns (string memory)
    {
        return "LockUpModule";
    }
}

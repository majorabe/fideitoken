// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "@erc3643org/erc-3643/contracts/compliance/modular/modules/AbstractModuleUpgradeable.sol";

/**
 * @title MaxHoldersModule
 * @dev Compliance module that limits the number of unique token holders.
 *
 * This module enforces a maximum number of wallet addresses that can hold the token.
 * When the max is reached, new wallets cannot receive tokens.
 *
 * Key Features:
 * - Tracks unique holder count per compliance contract
 * - Prevents transfers to new wallets when max reached
 * - Allows transfers between existing holders
 * - Configurable per compliance instance
 *
 * Example Flow:
 *   - MaxHolders = 100
 *   - Existing holders: 95
 *   - Ana can transfer to new wallet Bruno (96 total) ✓
 *   - But Bruno cannot transfer to Carla if that would be holder 101 ✗
 */
contract MaxHoldersModule is AbstractModuleUpgradeable {

    // ===== EVENTS (custom to this module) =====
    event MaxHoldersLimitSet(address indexed compliance, uint256 maxHolders);
    event HolderCountUpdated(address indexed compliance, uint256 newCount);

    // ===== STATE =====

    /// @dev Maps compliance contract address → maximum allowed holders
    mapping(address => uint256) private _maxHoldersLimit;

    /// @dev Maps compliance contract address → current unique holder count
    mapping(address => uint256) private _holderCount;

    /// @dev Maps (compliance, holder) → true if address is a holder (for transfer tracking)
    mapping(address => mapping(address => bool)) private _isHolder;

    // ===== INITIALIZATION =====

    /**
     * @dev Initialize the module (UUPS pattern)
     * Called by ModularCompliance when module is registered
     */
    function initialize() public initializer {
        // No parameters needed for init - configured per compliance
    }

    // ===== CONFIGURATION =====

    /**
     * @dev Set maximum number of holders for a compliance contract
     * @param _compliance Address of the ModularCompliance contract
     * @param _maxHolders Maximum number of unique holders allowed
     */
    function setMaxHolders(address _compliance, uint256 _maxHolders)
        external
    {
        require(_maxHolders > 0, "MaxHoldersModule: max holders must be > 0");
        _maxHoldersLimit[_compliance] = _maxHolders;
        emit MaxHoldersLimitSet(_compliance, _maxHolders);
    }

    /**
     * @dev Get the maximum holder limit for a compliance
     */
    function getMaxHoldersLimit(address _compliance)
        external
        view
        returns (uint256)
    {
        return _maxHoldersLimit[_compliance];
    }

    /**
     * @dev Get current holder count for a compliance
     */
    function getHolderCount(address _compliance)
        external
        view
        returns (uint256)
    {
        return _holderCount[_compliance];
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
        // This module is plug & play (can be added/removed dynamically)
        return true;
    }

    /**
     * @dev CHECK if transfer is allowed (READ-ONLY phase)
     *
     * CRITICAL: This function MUST NOT modify state.
     * Returns true if:
     *   1. No limit is set, OR
     *   2. Recipient is already a holder, OR
     *   3. Adding recipient wouldn't exceed the limit
     *
     * @param _from Sender address
     * @param _to Recipient address
     * @param _value Amount (not used in this module)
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
        // If no limit set, always allow
        if (_maxHoldersLimit[_compliance] == 0) {
            return true;
        }

        // If recipient already holds tokens, allow transfer
        if (_isHolder[_compliance][_to]) {
            return true;
        }

        // If recipient is new, check if we can add a new holder
        return _holderCount[_compliance] < _maxHoldersLimit[_compliance];
    }

    /**
     * @dev Execute on successful transfer (STATE UPDATE phase)
     * This is where we update holder tracking
     *
     * @param _from Sender address
     * @param _to Recipient address
     * @param _value Amount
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

        // If recipient is new holder, increment count
        if (!_isHolder[_compliance][_to]) {
            _isHolder[_compliance][_to] = true;
            _holderCount[_compliance]++;
            emit HolderCountUpdated(_compliance, _holderCount[_compliance]);
        }

        // Note: We don't decrement on transfer TO prevent holder count oscillation
        // A wallet stays in holder list even if balance reaches 0
        // This is intentional design - prevents griefing attacks
    }

    /**
     * @dev Execute on successful mint (STATE UPDATE phase)
     *
     * @param _to Recipient of minted tokens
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

        // If recipient hasn't received tokens yet, they're a new holder
        if (!_isHolder[_compliance][_to]) {
            _isHolder[_compliance][_to] = true;
            _holderCount[_compliance]++;
            emit HolderCountUpdated(_compliance, _holderCount[_compliance]);
        }
    }

    /**
     * @dev Execute on successful burn (STATE UPDATE phase)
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
        // We don't decrement holder count on burn
        // Address remains a "holder" even if balance reaches 0
        // This prevents holder count manipulation
    }

    /**
     * @dev Module name identifier
     * Used in logs and for identification
     */
    function name()
        external
        pure
        override
        returns (string memory)
    {
        return "MaxHoldersModule";
    }
}

// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

/**
 * @title VestingSchedule
 * @dev Manages token vesting schedules for investors
 *
 * Vesting is the gradual unlocking of tokens over time.
 * This contract tracks when tokens become available for transfer.
 *
 * Vesting models supported:
 * 1. LINEAR: Tokens unlock evenly over time
 * 2. CLIFF: Tokens locked until a specific date, then all unlock
 * 3. GRADUATED: Multiple milestones, tokens unlock at each milestone
 *
 * Example (Linear 3-year vesting):
 *   - Investor receives 1000 tokens on 2024-01-01
 *   - Lock-up: 3 years (1095 days)
 *   - After 3 years: all tokens unlocked
 *   - Tokens unlock at ~2.74 tokens/day
 *
 * Integration with LockUpModule:
 * - VestingSchedule uses LockUpModule to freeze tokens
 * - As vesting progresses, frozen amount decreases
 * - After vesting ends, all tokens are free
 */

library VestingLib {

    // ===== TYPES =====

    enum VestingType {
        LINEAR,     // 0: Uniform unlock over time
        CLIFF,      // 1: All unlock at once after cliff
        GRADUATED   // 2: Multiple milestones with different unlock rates
    }

    struct VestingSchedule {
        VestingType vestingType;
        uint256 startTime;              // When vesting begins
        uint256 endTime;                // When vesting ends (all unlocked)
        uint256 totalAmount;            // Total tokens to vest
        uint256 cliffDuration;          // Days until first unlock (for CLIFF type)
        uint256[] milestoneTimes;       // Unix timestamps for GRADUATED
        uint256[] milestoneAmounts;     // Amounts unlocked at each milestone
    }

    // ===== CALCULATIONS =====

    /**
     * @dev Calculate unlocked amount at a given timestamp
     * Returns how many tokens are freely available (not locked)
     */
    function calculateUnlockedAmount(VestingSchedule memory schedule, uint256 timestamp)
        internal
        pure
        returns (uint256)
    {
        // Before vesting starts: nothing unlocked
        if (timestamp < schedule.startTime) {
            return 0;
        }

        // After vesting ends: everything unlocked
        if (timestamp >= schedule.endTime) {
            return schedule.totalAmount;
        }

        if (schedule.vestingType == VestingType.LINEAR) {
            return calculateLinearUnlock(schedule, timestamp);
        } else if (schedule.vestingType == VestingType.CLIFF) {
            return calculateCliffUnlock(schedule, timestamp);
        } else if (schedule.vestingType == VestingType.GRADUATED) {
            return calculateGraduatedUnlock(schedule, timestamp);
        }

        return 0;
    }

    /**
     * @dev Linear vesting: unlock rate = totalAmount / (endTime - startTime)
     */
    function calculateLinearUnlock(VestingSchedule memory schedule, uint256 timestamp)
        internal
        pure
        returns (uint256)
    {
        uint256 elapsed = timestamp - schedule.startTime;
        uint256 totalDuration = schedule.endTime - schedule.startTime;

        return (schedule.totalAmount * elapsed) / totalDuration;
    }

    /**
     * @dev Cliff vesting: nothing until cliff, then everything
     */
    function calculateCliffUnlock(VestingSchedule memory schedule, uint256 timestamp)
        internal
        pure
        returns (uint256)
    {
        uint256 cliffTime = schedule.startTime + schedule.cliffDuration;

        if (timestamp < cliffTime) {
            return 0;  // Still in cliff period
        } else {
            return schedule.totalAmount;  // All unlocked after cliff
        }
    }

    /**
     * @dev Graduated vesting: unlock at specified milestones
     */
    function calculateGraduatedUnlock(VestingSchedule memory schedule, uint256 timestamp)
        internal
        pure
        returns (uint256)
    {
        uint256 totalUnlocked = 0;

        for (uint256 i = 0; i < schedule.milestoneTimes.length; i++) {
            if (timestamp >= schedule.milestoneTimes[i]) {
                totalUnlocked += schedule.milestoneAmounts[i];
            } else {
                break;
            }
        }

        return totalUnlocked;
    }

    /**
     * @dev Calculate locked amount (inverse of unlocked)
     */
    function calculateLockedAmount(VestingSchedule memory schedule, uint256 timestamp)
        internal
        pure
        returns (uint256)
    {
        uint256 unlocked = calculateUnlockedAmount(schedule, timestamp);
        return schedule.totalAmount > unlocked ? schedule.totalAmount - unlocked : 0;
    }

    /**
     * @dev Get time when all tokens are unlocked
     */
    function getUnlockCompleteTime(VestingSchedule memory schedule)
        internal
        pure
        returns (uint256)
    {
        return schedule.endTime;
    }

    /**
     * @dev Check if vesting is complete
     */
    function isVestingComplete(VestingSchedule memory schedule, uint256 timestamp)
        internal
        pure
        returns (bool)
    {
        return timestamp >= schedule.endTime;
    }

    /**
     * @dev Get percentage of tokens unlocked (0-100)
     */
    function getUnlockPercentage(VestingSchedule memory schedule, uint256 timestamp)
        internal
        pure
        returns (uint256)
    {
        if (schedule.totalAmount == 0) {
            return 0;
        }

        uint256 unlocked = calculateUnlockedAmount(schedule, timestamp);
        return (unlocked * 100) / schedule.totalAmount;
    }
}

/**
 * @title VestingScheduleManager
 * @dev Manages vesting schedules for all investors
 */
contract VestingScheduleManager {

    // ===== STATE =====

    /// @dev Mapping: investor → vesting schedule
    mapping(address => VestingLib.VestingSchedule) public investorVesting;

    /// @dev Owner who can set vesting schedules
    address public owner;

    // ===== EVENTS =====

    event VestingScheduleCreated(
        address indexed investor,
        string vestingType,
        uint256 totalAmount,
        uint256 startTime,
        uint256 endTime
    );

    event VestingScheduleUpdated(
        address indexed investor,
        uint256 newEndTime
    );

    // ===== INITIALIZATION =====

    constructor() {
        owner = msg.sender;
    }

    // ===== SCHEDULE MANAGEMENT =====

    /**
     * @dev Create linear vesting for an investor
     *
     * @param investor Address receiving tokens
     * @param totalAmount Total tokens to vest
     * @param vestingDaysFromNow Duration of vesting in days
     */
    function createLinearVesting(
        address investor,
        uint256 totalAmount,
        uint256 vestingDaysFromNow
    )
        public
    {
        require(msg.sender == owner, "VestingScheduleManager: only owner");
        require(investor != address(0), "VestingScheduleManager: invalid investor");
        require(totalAmount > 0, "VestingScheduleManager: amount must be > 0");
        require(vestingDaysFromNow > 0, "VestingScheduleManager: duration must be > 0");

        uint256 startTime = block.timestamp;
        uint256 endTime = startTime + (vestingDaysFromNow * 1 days);

        investorVesting[investor] = VestingLib.VestingSchedule({
            vestingType: VestingLib.VestingType.LINEAR,
            startTime: startTime,
            endTime: endTime,
            totalAmount: totalAmount,
            cliffDuration: 0,
            milestoneTimes: new uint256[](0),
            milestoneAmounts: new uint256[](0)
        });

        emit VestingScheduleCreated(
            investor,
            "LINEAR",
            totalAmount,
            startTime,
            endTime
        );
    }

    /**
     * @dev Create cliff vesting for an investor
     *
     * @param investor Address receiving tokens
     * @param totalAmount Total tokens to vest
     * @param cliffDaysFromNow Days until tokens unlock
     */
    function createCliffVesting(
        address investor,
        uint256 totalAmount,
        uint256 cliffDaysFromNow
    )
        public
    {
        require(msg.sender == owner, "VestingScheduleManager: only owner");
        require(investor != address(0), "VestingScheduleManager: invalid investor");
        require(totalAmount > 0, "VestingScheduleManager: amount must be > 0");
        require(cliffDaysFromNow > 0, "VestingScheduleManager: cliff must be > 0");

        uint256 startTime = block.timestamp;
        uint256 cliffTime = startTime + (cliffDaysFromNow * 1 days);

        investorVesting[investor] = VestingLib.VestingSchedule({
            vestingType: VestingLib.VestingType.CLIFF,
            startTime: startTime,
            endTime: cliffTime,
            totalAmount: totalAmount,
            cliffDuration: cliffDaysFromNow * 1 days,
            milestoneTimes: new uint256[](0),
            milestoneAmounts: new uint256[](0)
        });

        emit VestingScheduleCreated(
            investor,
            "CLIFF",
            totalAmount,
            startTime,
            cliffTime
        );
    }

    // ===== QUERIES =====

    /**
     * @dev Get investor's current locked amount
     */
    function getLockedAmount(address investor) public view returns (uint256) {
        VestingLib.VestingSchedule memory schedule = investorVesting[investor];
        return VestingLib.calculateLockedAmount(schedule, block.timestamp);
    }

    /**
     * @dev Get investor's current unlocked amount
     */
    function getUnlockedAmount(address investor) public view returns (uint256) {
        VestingLib.VestingSchedule memory schedule = investorVesting[investor];
        return VestingLib.calculateUnlockedAmount(schedule, block.timestamp);
    }

    /**
     * @dev Get total vested amount
     */
    function getTotalAmount(address investor) public view returns (uint256) {
        return investorVesting[investor].totalAmount;
    }

    /**
     * @dev Get vesting completion percentage (0-100)
     */
    function getUnlockPercentage(address investor) public view returns (uint256) {
        VestingLib.VestingSchedule memory schedule = investorVesting[investor];
        return VestingLib.getUnlockPercentage(schedule, block.timestamp);
    }

    /**
     * @dev Get time when vesting ends
     */
    function getVestingEndTime(address investor) public view returns (uint256) {
        return investorVesting[investor].endTime;
    }

    /**
     * @dev Check if vesting is complete
     */
    function isVestingComplete(address investor) public view returns (bool) {
        VestingLib.VestingSchedule memory schedule = investorVesting[investor];
        return VestingLib.isVestingComplete(schedule, block.timestamp);
    }
}

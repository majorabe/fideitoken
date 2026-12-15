// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

/**
 * @title InvestmentClass
 * @dev Defines investment class types and their characteristics
 *
 * FideiToken supports multiple investment classes (tranches):
 *
 * SENIOR (FDS):
 *   - First priority in distributions
 *   - Protected from losses (up to their capital)
 *   - Lower returns due to lower risk
 *   - Longer lock-up period (5 years)
 *
 * JUNIOR (FDJ):
 *   - Second priority in distributions
 *   - Bears losses after Senior class
 *   - Higher potential returns
 *   - Medium lock-up period (3 years)
 *
 * AGRO (FDA):
 *   - Specialized for agricultural products
 *   - Custom distribution rules
 *   - Flexible lock-up period (varies by harvest)
 *   - Operational funding focus
 *
 * Technical Implementation:
 * - Each class is a separate ERC-3643 token
 * - All classes share the same IdentityRegistry
 * - One investor = one ONCHAINID = can hold all classes
 * - Independent compliance rules per class (MaxHolders, LockUp)
 * - Separate distributions per class
 * - Combined governance voting (all classes count)
 */

library InvestmentClassLib {

    // ===== TYPES =====

    enum Class {
        SENIOR,  // 0: First priority, low risk
        JUNIOR,  // 1: Second priority, medium risk
        AGRO     // 2: Agricultural, operational
    }

    // ===== CLASS METADATA =====

    struct ClassMetadata {
        Class classType;
        string name;                 // e.g., "FideiToken Senior"
        string symbol;               // e.g., "FDS"
        uint256 lockUpDurationDays;  // Vesting period
        uint256 priorityLevel;       // Distribution priority (1=highest, 3=lowest)
        bool isActive;               // Can mint/transfer
        string description;          // Long description
    }

    // ===== CLASS DEFINITIONS =====

    /**
     * @dev Get metadata for Senior class
     */
    function getSeniorClassMetadata() internal pure returns (ClassMetadata memory) {
        return ClassMetadata({
            classType: Class.SENIOR,
            name: "FideiToken Senior",
            symbol: "FDS",
            lockUpDurationDays: 1825,  // 5 years
            priorityLevel: 1,           // Highest priority
            isActive: true,
            description: "Senior class - First priority in distributions, capital protected, 5-year lock-up"
        });
    }

    /**
     * @dev Get metadata for Junior class
     */
    function getJuniorClassMetadata() internal pure returns (ClassMetadata memory) {
        return ClassMetadata({
            classType: Class.JUNIOR,
            name: "FideiToken Junior",
            symbol: "FDJ",
            lockUpDurationDays: 1095,  // 3 years
            priorityLevel: 2,           // Medium priority
            isActive: true,
            description: "Junior class - Second priority in distributions, 3-year lock-up, higher returns"
        });
    }

    /**
     * @dev Get metadata for Agro class
     */
    function getAgroClassMetadata() internal pure returns (ClassMetadata memory) {
        return ClassMetadata({
            classType: Class.AGRO,
            name: "FideiToken Agro",
            symbol: "FDA",
            lockUpDurationDays: 730,   // 2 years (flexible)
            priorityLevel: 3,           // Lower priority
            isActive: true,
            description: "Agro class - Agricultural focus, operational funding, flexible lock-up"
        });
    }

    /**
     * @dev Get metadata for any class
     */
    function getClassMetadata(Class classType)
        internal
        pure
        returns (ClassMetadata memory)
    {
        if (classType == Class.SENIOR) {
            return getSeniorClassMetadata();
        } else if (classType == Class.JUNIOR) {
            return getJuniorClassMetadata();
        } else if (classType == Class.AGRO) {
            return getAgroClassMetadata();
        } else {
            revert("InvestmentClass: unknown class");
        }
    }

    /**
     * @dev Get class name from enum
     */
    function getClassName(Class classType) internal pure returns (string memory) {
        if (classType == Class.SENIOR) {
            return "SENIOR";
        } else if (classType == Class.JUNIOR) {
            return "JUNIOR";
        } else if (classType == Class.AGRO) {
            return "AGRO";
        } else {
            return "UNKNOWN";
        }
    }

    /**
     * @dev Get class symbol from enum
     */
    function getClassSymbol(Class classType) internal pure returns (string memory) {
        if (classType == Class.SENIOR) {
            return "FDS";
        } else if (classType == Class.JUNIOR) {
            return "FDJ";
        } else if (classType == Class.AGRO) {
            return "FDA";
        } else {
            return "???";
        }
    }

    /**
     * @dev Check if class is valid
     */
    function isValidClass(uint256 classIndex) internal pure returns (bool) {
        return classIndex <= uint256(Class.AGRO);
    }

    /**
     * @dev Compare priority levels (lower number = higher priority)
     */
    function comparePriority(Class classA, Class classB)
        internal
        pure
        returns (int8)
    {
        uint256 priorityA = getClassMetadata(classA).priorityLevel;
        uint256 priorityB = getClassMetadata(classB).priorityLevel;

        if (priorityA < priorityB) {
            return -1;  // A has higher priority
        } else if (priorityA > priorityB) {
            return 1;   // B has higher priority
        } else {
            return 0;   // Same priority
        }
    }
}

/**
 * @title InvestmentClassRegistry
 * @dev Registry contract to track investment classes across tokens
 *
 * This contract helps manage multiple token classes:
 * - Tracks which tokens belong to which class
 * - Validates class assignments
 * - Provides class metadata lookups
 */
contract InvestmentClassRegistry {

    // ===== STATE =====

    /// @dev Mapping: token address → class type
    mapping(address => InvestmentClassLib.Class) public tokenToClass;

    /// @dev All registered tokens for each class
    mapping(uint256 => address[]) public tokensByClass;

    /// @dev Owner who can register classes
    address public owner;

    // ===== EVENTS =====

    event InvestmentClassRegistered(
        address indexed tokenAddress,
        string className,
        string symbol,
        uint256 lockUpDays
    );

    // ===== INITIALIZATION =====

    constructor() {
        owner = msg.sender;
    }

    // ===== REGISTRATION =====

    /**
     * @dev Register a token as an investment class
     * Only owner can call
     *
     * @param tokenAddress Address of token contract
     * @param classType Class type (0=SENIOR, 1=JUNIOR, 2=AGRO)
     */
    function registerClass(address tokenAddress, uint256 classType)
        public
    {
        require(msg.sender == owner, "InvestmentClassRegistry: only owner");
        require(tokenAddress != address(0), "InvestmentClassRegistry: invalid token");
        require(
            InvestmentClassLib.isValidClass(classType),
            "InvestmentClassRegistry: invalid class"
        );

        InvestmentClassLib.Class classEnum = InvestmentClassLib.Class(classType);
        tokenToClass[tokenAddress] = classEnum;
        tokensByClass[classType].push(tokenAddress);

        InvestmentClassLib.ClassMetadata memory metadata =
            InvestmentClassLib.getClassMetadata(classEnum);

        emit InvestmentClassRegistered(
            tokenAddress,
            metadata.name,
            metadata.symbol,
            metadata.lockUpDurationDays
        );
    }

    // ===== QUERIES =====

    /**
     * @dev Get class of a token
     */
    function getClass(address tokenAddress)
        public
        view
        returns (string memory)
    {
        InvestmentClassLib.Class classType = tokenToClass[tokenAddress];
        return InvestmentClassLib.getClassName(classType);
    }

    /**
     * @dev Get all tokens for a class
     */
    function getTokensForClass(uint256 classType)
        public
        view
        returns (address[] memory)
    {
        return tokensByClass[classType];
    }

    /**
     * @dev Get token count for a class
     */
    function getTokenCountForClass(uint256 classType)
        public
        view
        returns (uint256)
    {
        return tokensByClass[classType].length;
    }
}

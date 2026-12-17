// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

interface ISecurityToken {
    function balanceOf(address account) external view returns (uint256);
    function identityRegistry() external view returns (address);
}

interface IIdentityCheck {
    function isVerified(address wallet) external view returns (bool);
}

/// Reparte un token de pago según el saldo del token T-REX al crear la distribución.
contract Distributor is Ownable, ReentrancyGuard {
    struct Distribution {
        address paymentToken;
        address securityToken;
        address registry;
        uint256 totalAmount;
        uint256 snapshotSupply;
        uint256 snapshotBlock;
        uint256 claimedAmount;
        bool exists;
    }

    mapping(address => bool) public isAgent;
    mapping(uint256 => Distribution) public distributions;
    mapping(uint256 => mapping(address => uint256)) public snapshotOf;
    mapping(uint256 => mapping(address => bool)) public hasClaimed;
    uint256 public nextId = 1;

    event Created(uint256 indexed id, address indexed securityToken, uint256 amount, uint256 snapshotBlock);
    event Claimed(uint256 indexed id, address indexed investor, uint256 amount);

    error NotAgent();
    error NothingToClaim();
    error AlreadyClaimed();
    error NotVerified();

    constructor(address agent) {
        isAgent[msg.sender] = true;
        if (agent != address(0)) isAgent[agent] = true;
    }

    function setAgent(address agent, bool enabled) external onlyOwner {
        isAgent[agent] = enabled;
    }

    function create(
        address paymentToken,
        address securityToken,
        uint256 amount,
        address[] calldata holders
    ) external returns (uint256 id) {
        if (!isAgent[msg.sender]) revert NotAgent();
        require(amount > 0, "monto");
        require(holders.length > 0, "tenedores");
        IERC20(paymentToken).transferFrom(msg.sender, address(this), amount);

        id = nextId++;
        uint256 supply;
        for (uint256 i = 0; i < holders.length; i++) {
            address holder = holders[i];
            uint256 balance = ISecurityToken(securityToken).balanceOf(holder);
            if (balance == 0 || snapshotOf[id][holder] != 0) continue;
            snapshotOf[id][holder] = balance;
            supply += balance;
        }
        require(supply > 0, "supply");

        distributions[id] = Distribution({
            paymentToken: paymentToken,
            securityToken: securityToken,
            registry: ISecurityToken(securityToken).identityRegistry(),
            totalAmount: amount,
            snapshotSupply: supply,
            snapshotBlock: block.number,
            claimedAmount: 0,
            exists: true
        });
        emit Created(id, securityToken, amount, block.number);
    }

    function claimable(uint256 id, address investor) public view returns (uint256) {
        Distribution memory dist = distributions[id];
        if (!dist.exists || hasClaimed[id][investor]) return 0;
        uint256 balance = snapshotOf[id][investor];
        if (balance == 0) return 0;
        return (dist.totalAmount * balance) / dist.snapshotSupply;
    }

    function claim(uint256 id) external nonReentrant {
        if (hasClaimed[id][msg.sender]) revert AlreadyClaimed();
        Distribution storage dist = distributions[id];
        require(dist.exists, "distribucion");
        if (!IIdentityCheck(dist.registry).isVerified(msg.sender)) revert NotVerified();
        uint256 amount = claimable(id, msg.sender);
        if (amount == 0) revert NothingToClaim();
        hasClaimed[id][msg.sender] = true;
        dist.claimedAmount += amount;
        IERC20(dist.paymentToken).transfer(msg.sender, amount);
        emit Claimed(id, msg.sender, amount);
    }
}

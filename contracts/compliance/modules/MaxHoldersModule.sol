// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "@erc3643org/erc-3643/contracts/compliance/modular/IModularCompliance.sol";
import "@erc3643org/erc-3643/contracts/compliance/modular/modules/AbstractModuleUpgradeable.sol";

/// Tope de inversores. El paquete T-REX 4.1.3 no publica MaxHoldersModule;
/// este módulo usa la misma interfaz IModule y se engancha igual que los oficiales.
contract MaxHoldersModule is AbstractModuleUpgradeable {
    mapping(address => uint256) private _maxHolders;
    mapping(address => uint256) private _holderCount;
    mapping(address => mapping(address => bool)) private _holder;

    event MaxHoldersSet(address indexed compliance, uint256 maxHolders);

    error HolderLimitReached(address compliance);

    function initialize() external initializer {
        __AbstractModule_init();
    }

    function setMaxHolders(uint256 maxHolders) external onlyComplianceCall {
        _maxHolders[msg.sender] = maxHolders;
        emit MaxHoldersSet(msg.sender, maxHolders);
    }

    function getMaxHoldersLimit(address compliance) external view returns (uint256) {
        return _maxHolders[compliance];
    }

    function getHolderCount(address compliance) external view returns (uint256) {
        return _holderCount[compliance];
    }

    function moduleCheck(
        address,
        address to,
        uint256 value,
        address compliance
    ) external view override returns (bool) {
        if (value == 0 || _holder[compliance][to] || _maxHolders[compliance] == 0) return true;
        return _holderCount[compliance] < _maxHolders[compliance];
    }

    function moduleTransferAction(address from, address to, uint256) external override onlyComplianceCall {
        _track(msg.sender, to);
        address token = IModularCompliance(msg.sender).getTokenBound();
        if (token != address(0) && _balance(token, from) == 0) _forget(msg.sender, from);
    }

    function moduleMintAction(address to, uint256) external override onlyComplianceCall {
        _track(msg.sender, to);
    }

    function moduleBurnAction(address from, uint256) external override onlyComplianceCall {
        address token = IModularCompliance(msg.sender).getTokenBound();
        if (token != address(0) && _balance(token, from) == 0) _forget(msg.sender, from);
    }

    function canComplianceBind(address) external pure override returns (bool) {
        return true;
    }

    function isPlugAndPlay() external pure override returns (bool) {
        return true;
    }

    function name() public pure override returns (string memory) {
        return "MaxHoldersModule";
    }

    function _track(address compliance, address wallet) internal {
        if (wallet == address(0) || _holder[compliance][wallet]) return;
        uint256 max = _maxHolders[compliance];
        if (max != 0 && _holderCount[compliance] >= max) revert HolderLimitReached(compliance);
        _holder[compliance][wallet] = true;
        _holderCount[compliance] += 1;
    }

    function _forget(address compliance, address wallet) internal {
        if (!_holder[compliance][wallet]) return;
        _holder[compliance][wallet] = false;
        _holderCount[compliance] -= 1;
    }

    function _balance(address token, address wallet) internal view returns (uint256) {
        (bool ok, bytes memory data) = token.staticcall(abi.encodeWithSignature("balanceOf(address)", wallet));
        if (!ok || data.length < 32) return 0;
        return abi.decode(data, (uint256));
    }
}

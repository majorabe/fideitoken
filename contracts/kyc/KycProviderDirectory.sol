// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./IKycProvider.sol";

/**
 * @title KycProviderDirectory
 * @notice Lista de proveedores de KYC. El primero es la plataforma.
 * Agregar otro no toca el token: después hay que autorizar su ClaimIssuer
 * en el Trusted Issuers Registry.
 */
contract KycProviderDirectory is Ownable {
    IKycProvider[] private _providers;

    event ProviderAdded(address indexed provider, address indexed issuer);

    function addProvider(IKycProvider provider) external onlyOwner {
        require(address(provider) != address(0), "provider vacio");
        require(provider.signingKey() != owner(), "la clave de firma no puede ser la del owner");
        _providers.push(provider);
        emit ProviderAdded(address(provider), provider.issuer());
    }

    function providerCount() external view returns (uint256) {
        return _providers.length;
    }

    function providerAt(uint256 index) external view returns (address) {
        return address(_providers[index]);
    }
}

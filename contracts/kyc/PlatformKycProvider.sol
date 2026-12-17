// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "./IKycProvider.sol";

/**
 * @title PlatformKycProvider
 * @notice Emisor de la prueba: la propia plataforma.
 * La clave de firma se fija en el deploy y no puede ser quien despliega.
 */
contract PlatformKycProvider is IKycProvider {
    address public immutable issuer;
    address public immutable signingKey;
    uint256 public immutable claimTopic;

    constructor(address issuer_, address signingKey_, uint256 claimTopic_) {
        require(issuer_ != address(0) && signingKey_ != address(0), "direccion vacia");
        require(signingKey_ != msg.sender, "la clave de firma no es la del deployer");
        issuer = issuer_;
        signingKey = signingKey_;
        claimTopic = claimTopic_;
    }

    function name() external pure returns (string memory) {
        return "Plataforma";
    }
}

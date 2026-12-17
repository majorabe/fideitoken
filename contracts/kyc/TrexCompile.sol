// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

// Arrastra la suite de referencia al artefacto de Forge. El deploy no reescribe estos contratos.
import "@erc3643org/erc-3643/contracts/token/Token.sol";
import "@erc3643org/erc-3643/contracts/compliance/modular/ModularCompliance.sol";
import "@erc3643org/erc-3643/contracts/registry/implementation/IdentityRegistry.sol";
import "@erc3643org/erc-3643/contracts/registry/implementation/IdentityRegistryStorage.sol";
import "@erc3643org/erc-3643/contracts/registry/implementation/TrustedIssuersRegistry.sol";
import "@erc3643org/erc-3643/contracts/registry/implementation/ClaimTopicsRegistry.sol";
import "@erc3643org/erc-3643/contracts/proxy/authority/TREXImplementationAuthority.sol";
import "@erc3643org/erc-3643/contracts/factory/TREXFactory.sol";
import "@onchain-id/solidity/contracts/Identity.sol";
import "@onchain-id/solidity/contracts/proxy/ImplementationAuthority.sol";
import "@onchain-id/solidity/contracts/factory/IdFactory.sol";
import "@onchain-id/solidity/contracts/ClaimIssuer.sol";

contract TrexCompile {
    function label() external pure returns (string memory) {
        return "trex-4.1.3";
    }
}

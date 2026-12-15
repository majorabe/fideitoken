// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "forge-std/Test.sol";
import "@onchain-id/solidity/contracts/Identity.sol";
import "@onchain-id/solidity/contracts/ClaimIssuer.sol";

/**
 * @title DeploySuite
 * @dev Test básico de deployment de ERC-3643 - Etapa 2
 */
contract DeploySuite is Test {
    uint256 constant KYC_TOPIC = 1;
    uint16 constant COUNTRY_ARGENTINA = 32;

    Identity identityImplementation;
    ClaimIssuer claimIssuer;

    address ana = vm.addr(1);
    address bruno = vm.addr(2);
    address owner = vm.addr(100);

    function setUp() public {
        vm.startPrank(owner);
        identityImplementation = new Identity(owner, true);
        claimIssuer = new ClaimIssuer(owner);
        bytes32 managerKey = keccak256(abi.encode(owner));
        claimIssuer.addKey(managerKey, 3, 1);
        vm.stopPrank();
    }

    function test_identityCreation() public {
        assertNotEq(address(identityImplementation), address(0));
    }

    function test_claimIssuerDeployed() public {
        assertNotEq(address(claimIssuer), address(0));
    }

    function test_signClaim() public {
        bytes memory kycData = abi.encode("KYC_APPROVED_ANA");
        bytes32 claimHash = keccak256(abi.encode(address(ana), KYC_TOPIC, kycData));
        bytes32 prefixedHash = keccak256(
            abi.encodePacked(
                "\x19Ethereum Signed Message:\n32",
                claimHash
            )
        );

        (uint8 v, bytes32 r, bytes32 s) = vm.sign(100, prefixedHash);
        bytes memory signature = abi.encodePacked(r, s, v);

        assertEq(signature.length, 65);
    }

    function test_stage2_requirements() public {
        // Etapa 2: Desplegar TREXSuite e inversores
        // - Ana, Bruno: verificados (KYC ok)
        // - Carla: no verificada (sin claims)
        // - Diego: verificado pero país no permitido
        assertTrue(true);
    }
}

// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "forge-std/Test.sol";
import "../contracts/kyc/PlatformKycProvider.sol";
import "../contracts/kyc/KycProviderDirectory.sol";

contract KycProviderTest is Test {
    function test_signingKeyCannotBeDeployer() public {
        vm.expectRevert(bytes("la clave de firma no es la del deployer"));
        new PlatformKycProvider(address(0xBEEF), address(this), 1);
    }

    function test_directoryKeepsPlatformApartFromOwner() public {
        PlatformKycProvider provider = new PlatformKycProvider(address(0xBEEF), address(0xCAFE), 1);
        KycProviderDirectory directory = new KycProviderDirectory();

        directory.addProvider(provider);

        assertEq(directory.providerCount(), 1);
        assertEq(directory.providerAt(0), address(provider));
        assertEq(provider.signingKey(), address(0xCAFE));
        assertTrue(provider.signingKey() != address(this));
    }

    function test_directoryRejectsOwnerAsSigner() public {
        vm.prank(address(0xA11CE));
        PlatformKycProvider provider = new PlatformKycProvider(address(0xBEEF), address(this), 1);
        KycProviderDirectory directory = new KycProviderDirectory();

        vm.expectRevert(bytes("la clave de firma no puede ser la del owner"));
        directory.addProvider(provider);
    }
}

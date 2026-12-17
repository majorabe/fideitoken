// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "forge-std/Test.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "../contracts/distribution/Distributor.sol";

contract Pago is ERC20 {
    constructor() ERC20("Mock USDC", "USDC") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract Registro is IIdentityCheck {
    mapping(address => bool) public verified;

    function set(address wallet, bool value) external {
        verified[wallet] = value;
    }

    function isVerified(address wallet) external view returns (bool) {
        return verified[wallet];
    }
}

contract Seguridad is ERC20 {
    address public registry;

    constructor(address registry_) ERC20("Fidei", "FDT") {
        registry = registry_;
    }

    function identityRegistry() external view returns (address) {
        return registry;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract DistributorTest is Test {
    Pago pago;
    Registro registro;
    Seguridad token;
    Distributor distributor;
    address agent = address(0xA11CE);
    address ana = address(0xA1A);
    address bruno = address(0xB2B);

    function setUp() public {
        pago = new Pago();
        registro = new Registro();
        token = new Seguridad(address(registro));
        distributor = new Distributor(agent);
        registro.set(ana, true);
        registro.set(bruno, true);
        token.mint(ana, 75 ether);
        token.mint(bruno, 25 ether);
        pago.mint(agent, 100e6);
        vm.prank(agent);
        pago.approve(address(distributor), type(uint256).max);
    }

    function test_repartoProporcional() public {
        address[] memory holders = new address[](2);
        holders[0] = ana;
        holders[1] = bruno;
        vm.prank(agent);
        uint256 id = distributor.create(address(pago), address(token), 100e6, holders);

        assertEq(distributor.claimable(id, ana), 75e6);
        assertEq(distributor.claimable(id, bruno), 25e6);

        vm.prank(ana);
        distributor.claim(id);
        vm.prank(bruno);
        distributor.claim(id);

        assertEq(pago.balanceOf(ana), 75e6);
        assertEq(pago.balanceOf(bruno), 25e6);
        assertEq(pago.balanceOf(address(distributor)), 0);
    }

    function test_noReclamaDosVeces() public {
        address[] memory holders = new address[](1);
        holders[0] = ana;
        vm.prank(agent);
        uint256 id = distributor.create(address(pago), address(token), 75e6, holders);

        vm.prank(ana);
        distributor.claim(id);
        vm.prank(ana);
        vm.expectRevert(Distributor.AlreadyClaimed.selector);
        distributor.claim(id);
        assertEq(pago.balanceOf(ana), 75e6);
    }

    function test_sinVerificarNoCobra() public {
        address cara = address(0xC0);
        token.mint(cara, 10 ether);
        address[] memory holders = new address[](1);
        holders[0] = cara;
        vm.prank(agent);
        uint256 id = distributor.create(address(pago), address(token), 10e6, holders);
        vm.prank(cara);
        vm.expectRevert(Distributor.NotVerified.selector);
        distributor.claim(id);
    }
}

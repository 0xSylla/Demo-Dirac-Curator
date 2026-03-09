// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/MockToken.sol";
import "../src/VaultRegistry.sol";
import "../src/VaultFactory.sol";

contract DeployScript is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerKey);

        // 1. Deploy MockToken (USDC-like, 6 decimals)
        MockToken token = new MockToken("Mock USDC", "mUSDC", 6);
        console.log("MockToken deployed at:", address(token));

        // 2. Deploy VaultRegistry
        VaultRegistry registry = new VaultRegistry();
        console.log("VaultRegistry deployed at:", address(registry));

        // 3. Deploy VaultFactory with registry + default asset
        VaultFactory factory = new VaultFactory(address(registry), address(token));
        console.log("VaultFactory deployed at:", address(factory));

        // 4. Authorize the factory in the registry
        registry.setFactory(address(factory));
        console.log("Factory authorized in registry");

        vm.stopBroadcast();
    }
}

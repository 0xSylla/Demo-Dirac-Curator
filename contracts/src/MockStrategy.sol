// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title MockStrategy — Empty shell that holds funds to simulate positions.
contract MockStrategy {
    using SafeERC20 for IERC20;

    IERC20 public immutable asset;
    address public immutable vault;

    modifier onlyVault() {
        require(msg.sender == vault, "MockStrategy: caller is not the vault");
        _;
    }

    constructor(address _asset, address _vault) {
        asset = IERC20(_asset);
        vault = _vault;
    }

    /// @notice Vault sends funds here when opening a position.
    function deposit(uint256 amount) external onlyVault {
        asset.safeTransferFrom(vault, address(this), amount);
    }

    /// @notice Vault pulls funds back when closing a position.
    function withdraw(uint256 amount, address to) external onlyVault {
        asset.safeTransfer(to, amount);
    }

    function totalHeld() external view returns (uint256) {
        return asset.balanceOf(address(this));
    }
}

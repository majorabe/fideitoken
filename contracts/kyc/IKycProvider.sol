// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

/**
 * @title IKycProvider
 * @notice Un proveedor de KYC visto desde la aplicación.
 * El token no usa esta interfaz: mira el Trusted Issuers Registry.
 * Otro proveedor se suma implementando esto y registrando su ClaimIssuer,
 * sin modificar los contratos del token.
 */
interface IKycProvider {
    function name() external view returns (string memory);

    /// @notice ClaimIssuer (ONCHAINID) que firma el topic de KYC.
    function issuer() external view returns (address);

    /// @notice Cuenta con propósito 3. No es el deployer ni el owner del token.
    function signingKey() external view returns (address);

    function claimTopic() external view returns (uint256);
}

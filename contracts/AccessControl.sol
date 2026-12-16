// SPDX-License-Identifier: GPL-3.0-or-later
pragma solidity ^0.8.17;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title FideiTokenAccessControl
 * @dev Gestión de roles y permisos siguiendo estándar T-REX (ERC-3643)
 * Implementación segura de control de acceso basada en OpenZeppelin
 */
contract FideiTokenAccessControl is AccessControl, Ownable {
    // ===== ROLE DEFINITIONS =====

    /// @dev Admin principal - puede gestionar distribuciones, vesting, cumplimiento
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    /// @dev Gestor de distribuciones - solo puede crear/actualizar distribuciones
    bytes32 public constant DISTRIBUTION_MANAGER_ROLE = keccak256("DISTRIBUTION_MANAGER_ROLE");

    /// @dev Gestor de vesting - solo puede gestionar cronogramas de vesting
    bytes32 public constant VESTING_MANAGER_ROLE = keccak256("VESTING_MANAGER_ROLE");

    /// @dev Gestor de compliance - gestiona módulos de cumplimiento
    bytes32 public constant COMPLIANCE_MANAGER_ROLE = keccak256("COMPLIANCE_MANAGER_ROLE");

    /// @dev Gestor de identidades - gestiona registros de identidad
    bytes32 public constant IDENTITY_MANAGER_ROLE = keccak256("IDENTITY_MANAGER_ROLE");

    // ===== EVENTS =====

    event RoleGrantedWithReason(
        bytes32 indexed role,
        address indexed account,
        address indexed sender,
        string reason
    );

    event RoleRevokedWithReason(
        bytes32 indexed role,
        address indexed account,
        address indexed sender,
        string reason
    );

    // ===== CONSTRUCTOR =====

    constructor(address initialAdmin) {
        // El deployer es el owner por defecto (Ownable no requiere args en 0.8.17)
        
        // Asignar roles iniciales al admin inicial
        _grantRole(DEFAULT_ADMIN_ROLE, initialAdmin);
        _grantRole(ADMIN_ROLE, initialAdmin);

        emit RoleGrantedWithReason(
            ADMIN_ROLE,
            initialAdmin,
            msg.sender,
            "Admin inicial del deployment"
        );
    }

    // ===== ROLE MANAGEMENT (ADMIN ONLY) =====

    /**
     * @dev Otorgar rol de ADMIN
     * @param account Dirección que recibirá el rol
     * @param reason Razón del otorgamiento (para auditoría)
     */
    function grantAdminRole(address account, string memory reason)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        _grantRole(ADMIN_ROLE, account);
        emit RoleGrantedWithReason(ADMIN_ROLE, account, msg.sender, reason);
    }

    /**
     * @dev Otorgar rol de gestor de distribuciones
     * @param account Dirección que recibirá el rol
     * @param reason Razón del otorgamiento
     */
    function grantDistributionManagerRole(address account, string memory reason)
        external
        onlyRole(ADMIN_ROLE)
    {
        _grantRole(DISTRIBUTION_MANAGER_ROLE, account);
        emit RoleGrantedWithReason(DISTRIBUTION_MANAGER_ROLE, account, msg.sender, reason);
    }

    /**
     * @dev Otorgar rol de gestor de vesting
     * @param account Dirección que recibirá el rol
     * @param reason Razón del otorgamiento
     */
    function grantVestingManagerRole(address account, string memory reason)
        external
        onlyRole(ADMIN_ROLE)
    {
        _grantRole(VESTING_MANAGER_ROLE, account);
        emit RoleGrantedWithReason(VESTING_MANAGER_ROLE, account, msg.sender, reason);
    }

    /**
     * @dev Otorgar rol de gestor de compliance
     * @param account Dirección que recibirá el rol
     * @param reason Razón del otorgamiento
     */
    function grantComplianceManagerRole(address account, string memory reason)
        external
        onlyRole(ADMIN_ROLE)
    {
        _grantRole(COMPLIANCE_MANAGER_ROLE, account);
        emit RoleGrantedWithReason(COMPLIANCE_MANAGER_ROLE, account, msg.sender, reason);
    }

    /**
     * @dev Revocar cualquier rol (excepto DEFAULT_ADMIN_ROLE)
     * @param role Rol a revocar
     * @param account Dirección de la que se revocará el rol
     * @param reason Razón de la revocación
     */
    function revokeRoleWithReason(
        bytes32 role,
        address account,
        string memory reason
    )
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        require(role != DEFAULT_ADMIN_ROLE, "No se puede revocar DEFAULT_ADMIN_ROLE");
        _revokeRole(role, account);
        emit RoleRevokedWithReason(role, account, msg.sender, reason);
    }

    // ===== ROLE QUERIES =====

    /**
     * @dev Verificar si dirección tiene rol
     * @param account Dirección a verificar
     * @param role Rol a verificar
     * @return true si tiene el rol, false en caso contrario
     */
    function hasRoleCached(address account, bytes32 role)
        public
        view
        returns (bool)
    {
        return hasRole(role, account);
    }

    /**
     * @dev Obtener el tipo de rol principal del usuario
     * @param account Dirección del usuario
     * @return Tipo de rol (0=usuario, 1=distribution_manager, 2=vesting_manager, 3=admin, 4=owner)
     */
    function getUserRoleType(address account)
        external
        view
        returns (uint256)
    {
        if (owner() == account) {
            return 4; // OWNER
        }
        if (hasRole(ADMIN_ROLE, account)) {
            return 3; // ADMIN
        }
        if (hasRole(DISTRIBUTION_MANAGER_ROLE, account)) {
            return 1; // DISTRIBUTION_MANAGER
        }
        if (hasRole(VESTING_MANAGER_ROLE, account)) {
            return 2; // VESTING_MANAGER
        }
        return 0; // REGULAR USER
    }

    /**
     * @dev Verificar si es owner
     * @param account Dirección a verificar
     * @return true si es owner
     */
    function isOwner(address account) external view returns (bool) {
        return owner() == account;
    }

    /**
     * @dev Verificar si es admin (owner o ADMIN_ROLE)
     * @param account Dirección a verificar
     * @return true si es admin o superior
     */
    function isAdmin(address account) external view returns (bool) {
        return owner() == account || hasRole(ADMIN_ROLE, account);
    }

    /**
     * @dev Verificar si puede gestionar distribuciones
     * @param account Dirección a verificar
     * @return true si tiene permiso
     */
    function canManageDistributions(address account) external view returns (bool) {
        return owner() == account ||
               hasRole(ADMIN_ROLE, account) ||
               hasRole(DISTRIBUTION_MANAGER_ROLE, account);
    }

    /**
     * @dev Verificar si puede gestionar vesting
     * @param account Dirección a verificar
     * @return true si tiene permiso
     */
    function canManageVesting(address account) external view returns (bool) {
        return owner() == account ||
               hasRole(ADMIN_ROLE, account) ||
               hasRole(VESTING_MANAGER_ROLE, account);
    }

    /**
     * @dev Verificar si puede gestionar compliance
     * @param account Dirección a verificar
     * @return true si tiene permiso
     */
    function canManageCompliance(address account) external view returns (bool) {
        return owner() == account ||
               hasRole(ADMIN_ROLE, account) ||
               hasRole(COMPLIANCE_MANAGER_ROLE, account);
    }
}

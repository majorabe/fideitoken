/**
 * @title Admin Distributions
 * @dev Manage token distributions
 */

"use client";

import { RoleGuard } from "@/components/RoleGuard";
import { AdminDistributions } from "@/components/AdminDistributions";

export default function AdminDistributionsPage() {
  return (
    <RoleGuard requiredPermissions={["canCreateDistribution"]}>
      <AdminDistributions />
    </RoleGuard>
  );
}

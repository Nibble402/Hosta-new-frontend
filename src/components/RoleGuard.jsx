import React from 'react';
import { LockKeyhole, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function RoleGuard({
  allowedRoles = [],
  requireVerifiedOwner = false,
  fallback = null,
  children,
}) {
  const { loading, isAuthenticated, role, isVerifiedOwner } = useAuth();

  if (loading) {
    return (
      <div className="dashboard-guard" role="status">
        <LockKeyhole size={18} />
        <span>Verifying your account access...</span>
      </div>
    );
  }

  if (!isAuthenticated || !role) {
    return (
      fallback || (
        <div className="dashboard-guard" role="alert">
          <ShieldAlert size={18} />
          <span>Please log in to view this dashboard.</span>
        </div>
      )
    );
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return (
      fallback || (
        <div className="dashboard-guard" role="alert">
          <ShieldAlert size={18} />
          <span>You do not have permission to access this section.</span>
        </div>
      )
    );
  }

  if (requireVerifiedOwner && !isVerifiedOwner) {
    return (
      fallback || (
        <div className="dashboard-guard" role="alert">
          <ShieldAlert size={18} />
          <span>This action requires a verified hostel owner account.</span>
        </div>
      )
    );
  }

  return children;
}

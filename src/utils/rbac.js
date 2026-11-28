export const ROLES = Object.freeze({
  STUDENT: 'student',
  HOSTEL_OWNER: 'hostel_owner',
  ADMIN: 'admin',
});

export const ALLOWED_REGISTRATION_ROLES = Object.freeze([
  ROLES.STUDENT,
  ROLES.HOSTEL_OWNER,
]);

export const VERIFICATION_STATUS = Object.freeze({
  NOT_APPLICABLE: 'not_applicable',
  PENDING: 'pending',
  VERIFIED: 'verified',
  REJECTED: 'rejected',
});

/**
 * Resolves the authoritative user role from the server-stored Firestore profile
 * and Firebase Auth custom claims — never from client UI state or request hints.
 */
export function resolveAuthoritativeRole(profile, tokenClaims = {}) {
  if (tokenClaims?.admin === true) {
    return ROLES.ADMIN;
  }
  if (profile?.role === ROLES.HOSTEL_OWNER) {
    return ROLES.HOSTEL_OWNER;
  }
  if (profile?.role === ROLES.STUDENT) {
    return ROLES.STUDENT;
  }
  return null;
}

export function isStudent(profile, tokenClaims = {}) {
  return resolveAuthoritativeRole(profile, tokenClaims) === ROLES.STUDENT;
}

export function isHostelOwner(profile, tokenClaims = {}) {
  return resolveAuthoritativeRole(profile, tokenClaims) === ROLES.HOSTEL_OWNER;
}

export function isVerifiedHostelOwner(profile, tokenClaims = {}) {
  return (
    isHostelOwner(profile, tokenClaims) &&
    profile?.isVerifiedOwner === true &&
    profile?.verificationStatus === VERIFICATION_STATUS.VERIFIED
  );
}

export function isOrdinaryHostelOwner(profile, tokenClaims = {}) {
  return isHostelOwner(profile, tokenClaims) && !isVerifiedHostelOwner(profile, tokenClaims);
}

export function canAccessStudentDashboard(profile, tokenClaims = {}) {
  return isStudent(profile, tokenClaims);
}

export function canAccessOwnerDashboard(profile, tokenClaims = {}) {
  const role = resolveAuthoritativeRole(profile, tokenClaims);
  return role === ROLES.HOSTEL_OWNER || role === ROLES.ADMIN;
}

export function canPublishVerifiedListing(profile, tokenClaims = {}) {
  return (
    resolveAuthoritativeRole(profile, tokenClaims) === ROLES.ADMIN ||
    isVerifiedHostelOwner(profile, tokenClaims)
  );
}

export function getOwnerVerificationLabel(profile) {
  if (!profile || profile.role !== ROLES.HOSTEL_OWNER) return 'Not applicable';
  if (isVerifiedHostelOwner(profile)) return 'Verified hostel owner';
  if (profile.verificationStatus === VERIFICATION_STATUS.REJECTED) return 'Verification rejected';
  return 'Ordinary registered owner (pending verification)';
}

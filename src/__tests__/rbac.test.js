import { describe, it, expect } from 'vitest';
import {
  ROLES,
  VERIFICATION_STATUS,
  resolveAuthoritativeRole,
  isStudent,
  isHostelOwner,
  isVerifiedHostelOwner,
  isOrdinaryHostelOwner,
  canAccessStudentDashboard,
  canAccessOwnerDashboard,
  canPublishVerifiedListing,
  getOwnerVerificationLabel,
} from '../utils/rbac.js';

describe('RBAC helpers', () => {
  it('distinguishes student, ordinary hostel owner, verified owner, and admin', () => {
    const student = { uid: 'u1', role: ROLES.STUDENT, isVerifiedOwner: false, verificationStatus: 'not_applicable' };
    const ordinaryOwner = { uid: 'u2', role: ROLES.HOSTEL_OWNER, isVerifiedOwner: false, verificationStatus: 'pending' };
    const verifiedOwner = { uid: 'u3', role: ROLES.HOSTEL_OWNER, isVerifiedOwner: true, verificationStatus: 'verified' };
    const spoofedOwner = { uid: 'u4', role: ROLES.STUDENT, isVerifiedOwner: true, verificationStatus: 'verified' };

    expect(isStudent(student)).toBe(true);
    expect(canAccessStudentDashboard(student)).toBe(true);
    expect(canAccessOwnerDashboard(student)).toBe(false);

    expect(isHostelOwner(ordinaryOwner)).toBe(true);
    expect(isOrdinaryHostelOwner(ordinaryOwner)).toBe(true);
    expect(isVerifiedHostelOwner(ordinaryOwner)).toBe(false);
    expect(canAccessOwnerDashboard(ordinaryOwner)).toBe(true);
    expect(canAccessStudentDashboard(ordinaryOwner)).toBe(false);
    expect(canPublishVerifiedListing(ordinaryOwner)).toBe(false);
    expect(getOwnerVerificationLabel(ordinaryOwner)).toMatch(/ordinary registered owner/i);

    expect(isVerifiedHostelOwner(verifiedOwner)).toBe(true);
    expect(isOrdinaryHostelOwner(verifiedOwner)).toBe(false);
    expect(canPublishVerifiedListing(verifiedOwner)).toBe(true);
    expect(getOwnerVerificationLabel(verifiedOwner)).toBe('Verified hostel owner');

    // A student record with spoofed verification fields must NOT pass verified owner checks
    expect(isVerifiedHostelOwner(spoofedOwner)).toBe(false);

    // Admin is determined ONLY by server-minted token claims
    expect(resolveAuthoritativeRole(student, { admin: true })).toBe(ROLES.ADMIN);
    expect(resolveAuthoritativeRole({ role: 'admin' }, {})).toBeNull();
  });
});

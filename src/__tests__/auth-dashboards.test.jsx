import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';

const mockState = vi.hoisted(() => ({
  authCallback: null,
  profileCallback: null,
  registerUser: vi.fn(),
  loginUser: vi.fn(),
  logoutUser: vi.fn(),
  updateOwnProfile: vi.fn(),
  fetchOwnerHostels: vi.fn(async () => []),
  createHostelListing: vi.fn(),
}));

vi.mock('../lib/firebase.js', () => ({
  isFirebaseConfigured: true,
  auth: { name: 'mock-auth' },
  db: { name: 'mock-db' },
  requireFirebaseReady: () => ({ auth: { name: 'mock-auth' }, db: { name: 'mock-db' } }),
}));

vi.mock('../services/auth.js', () => ({
  subscribeToAuthState: (cb) => {
    mockState.authCallback = cb;
    return () => {};
  },
  getUserClaims: async (user) => user?.mockClaims || {},
  registerUser: mockState.registerUser,
  loginUser: mockState.loginUser,
  logoutUser: mockState.logoutUser,
}));

vi.mock('../services/profile.js', () => ({
  getUserProfile: vi.fn(),
  subscribeToOwnProfile: (_uid, cb) => {
    mockState.profileCallback = cb;
    return () => {};
  },
  updateOwnProfile: mockState.updateOwnProfile,
  toggleSavedHostelForUser: vi.fn(),
}));

vi.mock('../services/hostels.js', () => ({
  fetchOwnerHostels: mockState.fetchOwnerHostels,
  createHostelListing: mockState.createHostelListing,
  updateHostelListing: vi.fn(),
  deleteHostelListing: vi.fn(),
}));

import { AuthProvider } from '../context/AuthContext.jsx';
import RoleGuard from '../components/RoleGuard.jsx';
import StudentDashboard from '../components/StudentDashboard.jsx';
import OwnerDashboard from '../components/OwnerDashboard.jsx';

describe('RoleGuard and dashboards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState.authCallback = null;
    mockState.profileCallback = null;
  });

  it('blocks unauthenticated users via RoleGuard', async () => {
    render(
      <AuthProvider>
        <RoleGuard allowedRoles={['student']}>
          <div>Secret Student View</div>
        </RoleGuard>
      </AuthProvider>,
    );

    await act(async () => {
      mockState.authCallback(null);
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/please log in/i);
    });
    expect(screen.queryByText('Secret Student View')).not.toBeInTheDocument();
  });

  it('allows student to access StudentDashboard and blocks OwnerDashboard', async () => {
    render(
      <AuthProvider>
        <RoleGuard allowedRoles={['student']}>
          <StudentDashboard allHostels={[]} />
        </RoleGuard>
        <RoleGuard allowedRoles={['hostel_owner']}>
          <OwnerDashboard />
        </RoleGuard>
      </AuthProvider>,
    );

    await act(async () => {
      await mockState.authCallback({ uid: 'stu-1', email: 'stu@uni.edu' });
      mockState.profileCallback({
        uid: 'stu-1',
        fullName: 'Ngozi Obi',
        email: 'stu@uni.edu',
        role: 'student',
        savedHostelIds: [],
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Ngozi Obi/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/do not have permission/i)).toBeInTheDocument();
  });

  it('clearly distinguishes ordinary registered owner vs verified owner in OwnerDashboard', async () => {
    render(
      <AuthProvider>
        <RoleGuard allowedRoles={['hostel_owner']}>
          <OwnerDashboard />
        </RoleGuard>
      </AuthProvider>,
    );

    await act(async () => {
      await mockState.authCallback({ uid: 'own-1', email: 'own@hostel.ng' });
      mockState.profileCallback({
        uid: 'own-1',
        fullName: 'Kola Owner',
        businessName: 'Kola Suites',
        email: 'own@hostel.ng',
        phone: '+2348000000000',
        role: 'hostel_owner',
        isVerifiedOwner: false,
        verificationStatus: 'pending',
      });
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Ordinary Registered Owner — Verification Pending/i),
      ).toBeInTheDocument();
    });

    await act(async () => {
      mockState.profileCallback({
        uid: 'own-1',
        fullName: 'Kola Owner',
        businessName: 'Kola Suites',
        email: 'own@hostel.ng',
        phone: '+2348000000000',
        role: 'hostel_owner',
        isVerifiedOwner: true,
        verificationStatus: 'verified',
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/Verified hostel owner/i)).toBeInTheDocument();
    });
    expect(
      screen.queryByText(/Ordinary Registered Owner — Verification Pending/i),
    ).not.toBeInTheDocument();
  });

  it('prevents non-verified owners from passing requireVerifiedOwner RoleGuard', async () => {
    render(
      <AuthProvider>
        <RoleGuard allowedRoles={['hostel_owner']} requireVerifiedOwner>
          <div>Verified Only Action</div>
        </RoleGuard>
      </AuthProvider>,
    );

    await act(async () => {
      await mockState.authCallback({ uid: 'own-1', email: 'own@hostel.ng' });
      mockState.profileCallback({
        uid: 'own-1',
        role: 'hostel_owner',
        isVerifiedOwner: false,
        verificationStatus: 'pending',
      });
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/requires a verified hostel owner/i);
    });
  });
});

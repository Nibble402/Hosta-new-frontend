import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';

const mockState = vi.hoisted(() => ({
  authCallback: null,
  profileCallback: null,
  registerUser: vi.fn(),
  loginUser: vi.fn(),
  logoutUser: vi.fn(),
  updateOwnProfile: vi.fn(),
  toggleSavedHostelForUser: vi.fn(),
  fetchPublishedHostels: vi.fn(async () => []),
  fetchOwnerHostels: vi.fn(async () => []),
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
  getUserClaims: async () => ({}),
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
  toggleSavedHostelForUser: mockState.toggleSavedHostelForUser,
}));

vi.mock('../services/hostels.js', () => ({
  fetchPublishedHostels: mockState.fetchPublishedHostels,
  fetchOwnerHostels: mockState.fetchOwnerHostels,
  createHostelListing: vi.fn(),
  updateHostelListing: vi.fn(),
  deleteHostelListing: vi.fn(),
}));

import { AuthProvider } from '../context/AuthContext.jsx';
import App from '../App.jsx';

describe('End-to-end authentication flows and homepage preservation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState.authCallback = null;
    mockState.profileCallback = null;
  });

  it('preserves existing homepage and allows student signup, login, and logout', async () => {
    mockState.registerUser.mockResolvedValue({
      user: { uid: 'stu-1', email: 'ada@school.edu.ng' },
      profile: {
        uid: 'stu-1',
        fullName: 'Ada Student',
        email: 'ada@school.edu.ng',
        role: 'student',
        isVerifiedOwner: false,
        verificationStatus: 'not_applicable',
        savedHostelIds: [],
      },
    });
    mockState.logoutUser.mockResolvedValue();

    render(
      <AuthProvider>
        <App />
      </AuthProvider>,
    );

    await act(async () => {
      mockState.authCallback(null);
    });

    // Existing homepage elements remain intact
    expect(screen.getByText(/A place to land\./i)).toBeInTheDocument();
    expect(screen.getByText('Green Courts Residence')).toBeInTheDocument();

    // Register as student
    fireEvent.change(screen.getByPlaceholderText('Your full name'), {
      target: { value: 'Ada Student' },
    });
    const emailInputs = screen.getAllByPlaceholderText('you@example.com');
    fireEvent.change(emailInputs[1], { target: { value: 'ada@school.edu.ng' } });
    fireEvent.change(screen.getByPlaceholderText('At least 8 chars (letter + number)'), {
      target: { value: 'Password123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password again'), {
      target: { value: 'Password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(mockState.registerUser).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Ada Student',
          email: 'ada@school.edu.ng',
          role: 'student',
        }),
      );
    });

    // Student dashboard appears after registration
    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Ada Student/i)).toBeInTheDocument();
    });

    // Logout from signed-in panel
    fireEvent.click(screen.getAllByRole('button', { name: /log out/i })[0]);
    await waitFor(() => {
      expect(mockState.logoutUser).toHaveBeenCalledTimes(1);
    });
  });

  it('registers a hostel owner with required phone and shows ordinary owner dashboard', async () => {
    mockState.registerUser.mockResolvedValue({
      user: { uid: 'own-1', email: 'owner@hostels.ng' },
      profile: {
        uid: 'own-1',
        fullName: 'Chidi Owner',
        email: 'owner@hostels.ng',
        phone: '+2348011112222',
        businessName: 'Chidi Hostels',
        role: 'hostel_owner',
        isVerifiedOwner: false,
        verificationStatus: 'pending',
        savedHostelIds: [],
      },
    });

    render(
      <AuthProvider>
        <App />
      </AuthProvider>,
    );

    await act(async () => {
      mockState.authCallback(null);
    });

    fireEvent.click(screen.getByRole('radio', { name: /hostel owner/i }));
    fireEvent.change(screen.getByPlaceholderText('Your full name'), {
      target: { value: 'Chidi Owner' },
    });
    const emailInputs = screen.getAllByPlaceholderText('you@example.com');
    fireEvent.change(emailInputs[1], { target: { value: 'owner@hostels.ng' } });
    fireEvent.change(screen.getByPlaceholderText('+234 800 000 0000'), {
      target: { value: '+2348011112222' },
    });
    fireEvent.change(screen.getByPlaceholderText('At least 8 chars (letter + number)'), {
      target: { value: 'Password123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password again'), {
      target: { value: 'Password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(mockState.registerUser).toHaveBeenCalledWith(
        expect.objectContaining({
          role: 'hostel_owner',
          phone: '+2348011112222',
        }),
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Ordinary Registered Owner — Verification Pending/i),
      ).toBeInTheDocument();
    });
  });

  it('handles login errors cleanly without crashing', async () => {
    mockState.loginUser.mockRejectedValue(
      new Error('Incorrect email or password. Please check your details and try again.'),
    );

    render(
      <AuthProvider>
        <App />
      </AuthProvider>,
    );

    await act(async () => {
      mockState.authCallback(null);
    });

    const emailInputs = screen.getAllByPlaceholderText('you@example.com');
    fireEvent.change(emailInputs[0], { target: { value: 'ada@school.edu.ng' } });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'wrongpass1' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^log in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/incorrect email or password/i);
    });
  });
});

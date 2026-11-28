import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
  deleteUser: vi.fn(),
  setDoc: vi.fn(),
  getDoc: vi.fn(),
  updateDoc: vi.fn(),
  addDoc: vi.fn(),
  deleteDoc: vi.fn(),
  doc: vi.fn((_db, col, id) => ({ path: `${col}/${id}` })),
  collection: vi.fn((_db, col) => ({ path: col })),
  serverTimestamp: vi.fn(() => 'SERVER_TIME'),
  arrayUnion: vi.fn((v) => ({ union: v })),
  arrayRemove: vi.fn((v) => ({ remove: v })),
}));

vi.mock('../lib/firebase.js', () => ({
  isFirebaseConfigured: true,
  auth: { name: 'mock-auth' },
  db: { name: 'mock-db' },
  requireFirebaseReady: () => ({ auth: { name: 'mock-auth' }, db: { name: 'mock-db' } }),
}));

vi.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: mocks.createUserWithEmailAndPassword,
  signInWithEmailAndPassword: mocks.signInWithEmailAndPassword,
  signOut: mocks.signOut,
  updateProfile: mocks.updateProfile,
  onAuthStateChanged: vi.fn(() => () => {}),
  getIdTokenResult: vi.fn(async () => ({ claims: {} })),
  deleteUser: mocks.deleteUser,
}));

vi.mock('firebase/firestore', () => ({
  doc: mocks.doc,
  collection: mocks.collection,
  setDoc: mocks.setDoc,
  getDoc: mocks.getDoc,
  updateDoc: mocks.updateDoc,
  addDoc: mocks.addDoc,
  deleteDoc: mocks.deleteDoc,
  getDocs: vi.fn(async () => ({ docs: [] })),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  onSnapshot: vi.fn(() => () => {}),
  serverTimestamp: mocks.serverTimestamp,
  arrayUnion: mocks.arrayUnion,
  arrayRemove: mocks.arrayRemove,
}));

import { registerUser, loginUser, logoutUser } from '../services/auth.js';
import { updateOwnProfile, toggleSavedHostelForUser } from '../services/profile.js';
import { createHostelListing, deleteHostelListing } from '../services/hostels.js';

describe('auth, profile, and hostel services', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registers a student and forces unverified / non-admin defaults in Firestore', async () => {
    mocks.createUserWithEmailAndPassword.mockResolvedValue({
      user: { uid: 'stu-1', email: 'student@uni.edu' },
    });
    mocks.updateProfile.mockResolvedValue();
    mocks.setDoc.mockResolvedValue();

    const result = await registerUser({
      fullName: 'Tunde Bello',
      email: 'Student@Uni.edu',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'student',
      campus: 'University of Lagos',
    });

    expect(mocks.createUserWithEmailAndPassword).toHaveBeenCalledWith(
      expect.anything(),
      'student@uni.edu',
      'Password123',
    );
    expect(mocks.setDoc).toHaveBeenCalledWith(
      { path: 'users/stu-1' },
      expect.objectContaining({
        uid: 'stu-1',
        role: 'student',
        isVerifiedOwner: false,
        verificationStatus: 'not_applicable',
        savedHostelIds: [],
      }),
    );
    expect(result.profile.role).toBe('student');
  });

  it('registers a hostel owner as an ordinary registered owner (pending verification)', async () => {
    mocks.createUserWithEmailAndPassword.mockResolvedValue({
      user: { uid: 'own-1', email: 'owner@hostel.ng' },
    });
    mocks.updateProfile.mockResolvedValue();
    mocks.setDoc.mockResolvedValue();

    const result = await registerUser({
      fullName: 'Bola Ade',
      email: 'owner@hostel.ng',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'hostel_owner',
      phone: '+2348012345678',
      businessName: 'Emerald Hostels',
    });

    expect(result.profile.role).toBe('hostel_owner');
    expect(result.profile.isVerifiedOwner).toBe(false);
    expect(result.profile.verificationStatus).toBe('pending');
  });

  it('rolls back auth user creation if Firestore profile write fails', async () => {
    const createdUser = { uid: 'stu-fail' };
    mocks.createUserWithEmailAndPassword.mockResolvedValue({ user: createdUser });
    mocks.updateProfile.mockResolvedValue();
    mocks.setDoc.mockRejectedValue({ code: 'permission-denied' });
    mocks.deleteUser.mockResolvedValue();

    await expect(
      registerUser({
        fullName: 'Test User',
        email: 'test@uni.edu',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'student',
      }),
    ).rejects.toThrow(/permission/i);

    expect(mocks.deleteUser).toHaveBeenCalledWith(createdUser);
  });

  it('logs in user and loads own Firestore profile, and logs out cleanly', async () => {
    mocks.signInWithEmailAndPassword.mockResolvedValue({
      user: { uid: 'stu-1', email: 'student@uni.edu' },
    });
    mocks.getDoc.mockResolvedValue({
      exists: () => true,
      id: 'stu-1',
      data: () => ({ uid: 'stu-1', fullName: 'Tunde Bello', role: 'student' }),
    });
    mocks.signOut.mockResolvedValue();

    const res = await loginUser({ email: 'student@uni.edu', password: 'Password123' });
    expect(res.profile.fullName).toBe('Tunde Bello');

    await logoutUser();
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });

  it('prevents updating restricted role/verification fields via updateOwnProfile', async () => {
    mocks.updateDoc.mockResolvedValue();
    await updateOwnProfile('own-1', {
      fullName: 'Bola Updated',
      role: 'admin',
      isVerifiedOwner: true,
      verificationStatus: 'verified',
    });

    expect(mocks.updateDoc).toHaveBeenCalledWith(
      { path: 'users/own-1' },
      { fullName: 'Bola Updated', updatedAt: 'SERVER_TIME' },
    );
  });

  it('toggles saved hostels on the user profile', async () => {
    mocks.updateDoc.mockResolvedValue();
    await toggleSavedHostelForUser('stu-1', 'green-courts', false);
    expect(mocks.arrayUnion).toHaveBeenCalledWith('green-courts');

    await toggleSavedHostelForUser('stu-1', 'green-courts', true);
    expect(mocks.arrayRemove).toHaveBeenCalledWith('green-courts');
  });

  it('distinguishes ordinary vs verified owners when creating hostel listings and blocks students', async () => {
    mocks.addDoc.mockResolvedValue({ id: 'h-1' });

    const student = { uid: 'stu-1', role: 'student' };
    await expect(
      createHostelListing(student, {
        name: 'Fake Hostel',
        area: 'Akoka',
        campus: 'UNILAG',
        distance: '5 min',
        price: 100000,
        rooms: 2,
        available: 1,
        type: 'Shared room',
        amenities: ['Water'],
      }),
    ).rejects.toThrow(/only registered hostel owners/i);

    const ordinaryOwner = {
      uid: 'own-1',
      role: 'hostel_owner',
      isVerifiedOwner: false,
      verificationStatus: 'pending',
      fullName: 'Ordinary Owner',
    };
    const ordinaryListing = await createHostelListing(ordinaryOwner, {
      name: 'Pending Lodge',
      area: 'Akoka',
      campus: 'University of Lagos',
      distance: '6 min walk',
      price: 200000,
      rooms: 3,
      available: 2,
      type: 'Shared room',
      amenities: ['Water', 'Wi-Fi'],
    });
    expect(ordinaryListing.verified).toBe(false);
    expect(ordinaryListing.ownerVerified).toBe(false);
    expect(ordinaryListing.status).toBe('pending_verification');

    const verifiedOwner = {
      uid: 'own-2',
      role: 'hostel_owner',
      isVerifiedOwner: true,
      verificationStatus: 'verified',
      businessName: 'Verified Properties',
    };
    const verifiedListing = await createHostelListing(verifiedOwner, {
      name: 'Verified Lodge',
      area: 'Akoka',
      campus: 'University of Lagos',
      distance: '4 min walk',
      price: 250000,
      rooms: 5,
      available: 3,
      type: 'Private room',
      amenities: ['24/7 power', 'Wi-Fi'],
    });
    expect(verifiedListing.verified).toBe(true);
    expect(verifiedListing.ownerVerified).toBe(true);
    expect(verifiedListing.status).toBe('published');
  });

  it('prevents deleting another owner listing', async () => {
    await expect(
      deleteHostelListing({ uid: 'own-1', role: 'hostel_owner' }, 'h-2', 'own-2'),
    ).rejects.toThrow(/permission/i);
  });
});

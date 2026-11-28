import {
  doc,
  getDoc,
  onSnapshot,
  updateDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, requireFirebaseReady } from '../lib/firebase.js';
import { ROLES, VERIFICATION_STATUS } from '../utils/rbac.js';
import { validateProfileUpdate, mapAuthError } from '../utils/validation.js';

export function buildNewUserProfile({
  uid,
  fullName,
  email,
  role,
  campus = '',
  phone = '',
  businessName = '',
}) {
  const isOwner = role === ROLES.HOSTEL_OWNER;
  return {
    uid,
    fullName,
    email,
    role,
    // Security invariant: verified status ALWAYS starts false on self-registration.
    isVerifiedOwner: false,
    verificationStatus: isOwner
      ? VERIFICATION_STATUS.PENDING
      : VERIFICATION_STATUS.NOT_APPLICABLE,
    campus: campus || '',
    phone: phone || '',
    businessName: isOwner ? businessName || '' : '',
    savedHostelIds: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export async function getUserProfile(uid) {
  if (!uid) throw new Error('User ID is required to load profile.');
  const { db: firestore } = requireFirebaseReady();
  try {
    const snap = await getDoc(doc(firestore, 'users', uid));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}

export function subscribeToOwnProfile(uid, onData, onError) {
  if (!uid || !isFirebaseConfigured || !db) {
    return () => {};
  }
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      onData(snap.exists() ? { id: snap.id, ...snap.data() } : null);
    },
    (error) => {
      if (onError) onError(new Error(mapAuthError(error)));
    },
  );
}

export async function updateOwnProfile(uid, rawUpdates) {
  if (!uid) throw new Error('You must be signed in to update your profile.');
  const validation = validateProfileUpdate(rawUpdates);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { db: firestore } = requireFirebaseReady();
  try {
    await updateDoc(doc(firestore, 'users', uid), {
      ...validation.data,
      updatedAt: serverTimestamp(),
    });
    return validation.data;
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}

export async function toggleSavedHostelForUser(uid, hostelId, isCurrentlySaved) {
  if (!uid) throw new Error('Please log in to save hostels to your account.');
  if (!hostelId || typeof hostelId !== 'string') {
    throw new Error('Invalid hostel identifier.');
  }

  const { db: firestore } = requireFirebaseReady();
  try {
    await updateDoc(doc(firestore, 'users', uid), {
      savedHostelIds: isCurrentlySaved ? arrayRemove(hostelId) : arrayUnion(hostelId),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}

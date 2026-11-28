import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, requireFirebaseReady } from '../lib/firebase.js';
import {
  isHostelOwner,
  isVerifiedHostelOwner,
  resolveAuthoritativeRole,
  ROLES,
} from '../utils/rbac.js';
import { validateHostelInput, mapAuthError } from '../utils/validation.js';

export async function fetchPublishedHostels() {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const q = query(
      collection(db, 'hostels'),
      where('status', '==', 'published'),
      orderBy('price', 'asc'),
    );
    const snap = await getDocs(q);
    return snap.docs.map((item) => ({ id: item.id, ...item.data() }));
  } catch {
    return [];
  }
}

export async function fetchOwnerHostels(ownerId) {
  if (!ownerId || !isFirebaseConfigured || !db) return [];
  try {
    const q = query(
      collection(db, 'hostels'),
      where('ownerId', '==', ownerId),
      orderBy('createdAt', 'desc'),
    );
    const snap = await getDocs(q);
    return snap.docs.map((item) => ({ id: item.id, ...item.data() }));
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}

export async function createHostelListing(userProfile, rawInput, tokenClaims = {}) {
  if (!userProfile?.uid || !isHostelOwner(userProfile, tokenClaims)) {
    throw new Error('Only registered hostel owners can create hostel listings.');
  }

  const validation = validateHostelInput(rawInput);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { db: firestore } = requireFirebaseReady();
  const verifiedOwner = isVerifiedHostelOwner(userProfile, tokenClaims);
  const requestedStatus = rawInput?.status === 'draft' ? 'draft' : 'published';

  const payload = {
    ...validation.data,
    ownerId: userProfile.uid,
    ownerName: userProfile.businessName || userProfile.fullName || 'Hostel Owner',
    // Ordinary owners cannot publish verified listings; their submissions are flagged pending_verification.
    ownerVerified: verifiedOwner,
    verified: verifiedOwner,
    status: verifiedOwner ? requestedStatus : 'pending_verification',
    contactPhone: validation.data.contactPhone || userProfile.phone || '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(firestore, 'hostels'), payload);
    return { id: docRef.id, ...payload };
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}

export async function updateHostelListing(
  userProfile,
  hostelId,
  existingOwnerId,
  rawInput,
  tokenClaims = {},
) {
  const isAdmin = resolveAuthoritativeRole(userProfile, tokenClaims) === ROLES.ADMIN;
  const isOwner = Boolean(userProfile?.uid && userProfile.uid === existingOwnerId);

  if (!isAdmin && (!isOwner || !isHostelOwner(userProfile, tokenClaims))) {
    throw new Error('You do not have permission to edit this hostel listing.');
  }

  const validation = validateHostelInput(rawInput);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { db: firestore } = requireFirebaseReady();
  const verifiedOwner = isVerifiedHostelOwner(userProfile, tokenClaims);
  const requestedStatus = rawInput?.status === 'draft' ? 'draft' : 'published';

  const updates = {
    ...validation.data,
    ownerVerified: verifiedOwner,
    verified: verifiedOwner,
    status: verifiedOwner ? requestedStatus : 'pending_verification',
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(firestore, 'hostels', hostelId), updates);
    return { id: hostelId, ...updates };
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}

export async function deleteHostelListing(
  userProfile,
  hostelId,
  existingOwnerId,
  tokenClaims = {},
) {
  const isAdmin = resolveAuthoritativeRole(userProfile, tokenClaims) === ROLES.ADMIN;
  const isOwner = Boolean(userProfile?.uid && userProfile.uid === existingOwnerId);

  if (!isAdmin && !isOwner) {
    throw new Error('You do not have permission to delete this hostel listing.');
  }

  const { db: firestore } = requireFirebaseReady();
  try {
    await deleteDoc(doc(firestore, 'hostels', hostelId));
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}

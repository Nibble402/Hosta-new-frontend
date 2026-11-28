import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, requireFirebaseReady, requireFirebaseStorageReady } from '../lib/firebase.js';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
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
    images: [],
    imagePaths: [],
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

const MAX_PHOTOS = 6;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export async function uploadHostelPhotos(userProfile, hostelId, files, tokenClaims = {}) {
  const selected = Array.from(files || []);
  if (selected.length === 0) return [];
  if (!userProfile?.uid || !isHostelOwner(userProfile, tokenClaims)) {
    throw new Error('Only registered hostel owners can upload property photos.');
  }
  if (selected.some((file) => !ALLOWED_PHOTO_TYPES.includes(file.type))) {
    throw new Error('Choose JPG, PNG or WebP images.');
  }
  if (selected.some((file) => file.size > MAX_PHOTO_BYTES)) {
    throw new Error('Each photo must be 5 MB or smaller.');
  }

  const { db: firestore, storage } = requireFirebaseStorageReady();
  const listingRef = doc(firestore, 'hostels', hostelId);
  const listingSnap = await getDoc(listingRef);
  if (!listingSnap.exists() || listingSnap.data().ownerId !== userProfile.uid) {
    throw new Error('You can only add photos to your own hostel listing.');
  }

  const listing = listingSnap.data();
  const currentImages = Array.isArray(listing.images) ? listing.images : [];
  const currentPaths = Array.isArray(listing.imagePaths) ? listing.imagePaths : [];
  if (currentImages.length + selected.length > MAX_PHOTOS) {
    throw new Error(`A listing can have up to ${MAX_PHOTOS} photos.`);
  }

  const uploaded = [];
  try {
    for (const file of selected) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const photoRef = ref(storage, `hostelPhotos/${userProfile.uid}/${hostelId}/${crypto.randomUUID()}-${safeName}`);
      await uploadBytes(photoRef, file, { contentType: file.type });
      uploaded.push({ path: photoRef.fullPath, url: '' });
      uploaded[uploaded.length - 1].url = await getDownloadURL(photoRef);
    }

    const images = [...currentImages, ...uploaded.map((photo) => photo.url)];
    const imagePaths = [...currentPaths, ...uploaded.map((photo) => photo.path)];
    await updateDoc(listingRef, {
      images,
      imagePaths,
      image: images[0],
      updatedAt: serverTimestamp(),
    });
    return uploaded;
  } catch (error) {
    await Promise.allSettled(uploaded.map(({ path }) => deleteObject(ref(storage, path))));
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

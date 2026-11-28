import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
  getIdTokenResult,
  deleteUser,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, isFirebaseConfigured, requireFirebaseReady } from '../lib/firebase.js';
import {
  validateRegistrationInput,
  validateLoginInput,
  mapAuthError,
} from '../utils/validation.js';
import { buildNewUserProfile, getUserProfile } from './profile.js';

export async function registerUser(rawInput) {
  const validation = validateRegistrationInput(rawInput);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { auth: firebaseAuth, db: firestore } = requireFirebaseReady();
  const { fullName, email, password, role, campus, phone, businessName } = validation.data;

  let createdUser = null;
  try {
    const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    createdUser = credential.user;

    await updateProfile(createdUser, { displayName: fullName });

    const profilePayload = buildNewUserProfile({
      uid: createdUser.uid,
      fullName,
      email,
      role,
      campus,
      phone,
      businessName,
    });

    await setDoc(doc(firestore, 'users', createdUser.uid), profilePayload);

    return {
      user: createdUser,
      profile: {
        id: createdUser.uid,
        ...profilePayload,
      },
    };
  } catch (error) {
    // Prevent orphaned Auth accounts if Firestore profile creation fails.
    if (createdUser) {
      try {
        await deleteUser(createdUser);
      } catch {
        // Ignore cleanup failure; surface the primary mapped error below.
      }
    }
    throw new Error(mapAuthError(error));
  }
}

export async function loginUser(rawInput) {
  const validation = validateLoginInput(rawInput);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { auth: firebaseAuth } = requireFirebaseReady();
  const { email, password } = validation.data;

  try {
    const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
    const profile = await getUserProfile(credential.user.uid);
    return {
      user: credential.user,
      profile,
    };
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}

export async function logoutUser() {
  const { auth: firebaseAuth } = requireFirebaseReady();
  try {
    await signOut(firebaseAuth);
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
}

export async function getUserClaims(user) {
  if (!user) return {};
  try {
    const tokenResult = await getIdTokenResult(user);
    return tokenResult?.claims || {};
  } catch {
    return {};
  }
}

export function subscribeToAuthState(callback) {
  if (!isFirebaseConfigured || !auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

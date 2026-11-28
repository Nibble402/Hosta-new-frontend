import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { isFirebaseConfigured } from '../lib/firebase.js';
import {
  getUserClaims,
  loginUser,
  logoutUser,
  registerUser,
  subscribeToAuthState,
} from '../services/auth.js';
import {
  getUserProfile,
  subscribeToOwnProfile,
  toggleSavedHostelForUser,
  updateOwnProfile,
} from '../services/profile.js';
import {
  getOwnerVerificationLabel,
  isHostelOwner as checkIsHostelOwner,
  isOrdinaryHostelOwner,
  isStudent as checkIsStudent,
  isVerifiedHostelOwner,
  resolveAuthoritativeRole,
} from '../utils/rbac.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [claims, setClaims] = useState({});
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return undefined;
    }

    let unsubscribeProfile = () => {};

    const unsubscribeAuth = subscribeToAuthState(async (firebaseUser) => {
      unsubscribeProfile();
      setAuthError('');

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setClaims({});
        setLoading(false);
        return;
      }

      setUser(firebaseUser);
      setLoading(true);

      const userClaims = await getUserClaims(firebaseUser);
      setClaims(userClaims);

      unsubscribeProfile = subscribeToOwnProfile(
        firebaseUser.uid,
        (nextProfile) => {
          setProfile(nextProfile);
          setLoading(false);
        },
        (error) => {
          setAuthError(error.message);
          setLoading(false);
        },
      );
    });

    return () => {
      unsubscribeProfile();
      unsubscribeAuth();
    };
  }, []);

  async function register(input) {
    setAuthError('');
    const result = await registerUser(input);
    setUser(result.user);
    setProfile(result.profile);
    return result;
  }

  async function login(input) {
    setAuthError('');
    const result = await loginUser(input);
    setUser(result.user);
    setProfile(result.profile);
    const userClaims = await getUserClaims(result.user);
    setClaims(userClaims);
    return result;
  }

  async function logout() {
    setAuthError('');
    await logoutUser();
    setUser(null);
    setProfile(null);
    setClaims({});
  }

  async function refreshProfile() {
    if (!user?.uid) return null;
    const fresh = await getUserProfile(user.uid);
    setProfile(fresh);
    return fresh;
  }

  async function updateProfile(updates) {
    if (!user?.uid) throw new Error('You must be logged in to update your profile.');
    const sanitized = await updateOwnProfile(user.uid, updates);
    setProfile((prev) => (prev ? { ...prev, ...sanitized } : prev));
    return sanitized;
  }

  async function toggleSavedHostel(hostelId) {
    if (!user?.uid) throw new Error('Please log in to save hostels.');
    const currentSaved = Array.isArray(profile?.savedHostelIds) ? profile.savedHostelIds : [];
    const isCurrentlySaved = currentSaved.includes(hostelId);
    await toggleSavedHostelForUser(user.uid, hostelId, isCurrentlySaved);
    setProfile((prev) => {
      if (!prev) return prev;
      const prevIds = Array.isArray(prev.savedHostelIds) ? prev.savedHostelIds : [];
      const nextIds = isCurrentlySaved
        ? prevIds.filter((id) => id !== hostelId)
        : [...prevIds, hostelId];
      return { ...prev, savedHostelIds: nextIds };
    });
    return !isCurrentlySaved;
  }

  const value = useMemo(() => {
    const role = resolveAuthoritativeRole(profile, claims);
    const isStudent = checkIsStudent(profile, claims);
    const isHostelOwner = checkIsHostelOwner(profile, claims);
    const isVerifiedOwner = isVerifiedHostelOwner(profile, claims);
    const isOrdinaryOwner = isOrdinaryHostelOwner(profile, claims);

    return {
      user,
      profile,
      claims,
      loading,
      authError,
      isConfigured: isFirebaseConfigured,
      isAuthenticated: Boolean(user),
      role,
      isStudent,
      isHostelOwner,
      isVerifiedOwner,
      isOrdinaryOwner,
      verificationLabel: getOwnerVerificationLabel(profile),
      savedHostelIds: Array.isArray(profile?.savedHostelIds) ? profile.savedHostelIds : [],
      register,
      login,
      logout,
      refreshProfile,
      updateProfile,
      toggleSavedHostel,
    };
  }, [user, profile, claims, loading, authError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}

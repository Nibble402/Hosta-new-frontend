import { ALLOWED_REGISTRATION_ROLES } from './rbac.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d\s()-]{7,20}$/;
const ALLOWED_ROOM_TYPES = ['Shared room', 'Private room', 'Self-contained'];
const ALLOWED_PERIODS = ['per session', 'per semester', 'per month', 'per year'];
const ALLOWED_TINTS = ['sage', 'peach', 'lilac', 'blue', 'yellow', 'rose'];

export function cleanText(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function normalizeEmail(email) {
  return cleanText(email, 160).toLowerCase();
}

export function validateEmail(email) {
  const normalized = normalizeEmail(email);
  if (!normalized || !EMAIL_PATTERN.test(normalized)) {
    return { valid: false, value: normalized, error: 'Please enter a valid email address.' };
  }
  return { valid: true, value: normalized, error: null };
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password must be 128 characters or fewer.' };
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return { valid: false, error: 'Password must include at least one letter and one number.' };
  }
  return { valid: true, error: null };
}

export function validateFullName(name) {
  const cleaned = cleanText(name, 80);
  if (cleaned.length < 2) {
    return { valid: false, value: cleaned, error: 'Full name must be at least 2 characters.' };
  }
  return { valid: true, value: cleaned, error: null };
}

export function validatePhone(phone, { required = false } = {}) {
  const cleaned = cleanText(phone, 25);
  if (!cleaned) {
    return required
      ? { valid: false, value: '', error: 'Phone number is required for hostel owners.' }
      : { valid: true, value: '', error: null };
  }
  if (!PHONE_PATTERN.test(cleaned)) {
    return { valid: false, value: cleaned, error: 'Please enter a valid phone number (7–20 digits).' };
  }
  return { valid: true, value: cleaned, error: null };
}

export function validateRegistrationInput(input = {}) {
  const nameResult = validateFullName(input.fullName ?? input.name);
  if (!nameResult.valid) return { valid: false, error: nameResult.error };

  const emailResult = validateEmail(input.email);
  if (!emailResult.valid) return { valid: false, error: emailResult.error };

  const passwordResult = validatePassword(input.password);
  if (!passwordResult.valid) return { valid: false, error: passwordResult.error };

  if (input.password !== input.confirmPassword) {
    return { valid: false, error: 'Those passwords do not match. Please check them and try again.' };
  }

  const role = typeof input.role === 'string' ? input.role.trim() : '';
  if (!ALLOWED_REGISTRATION_ROLES.includes(role)) {
    return { valid: false, error: 'Please select a valid account type (Student or Hostel owner).' };
  }

  const isOwner = role === 'hostel_owner';
  const phoneResult = validatePhone(input.phone, { required: isOwner });
  if (!phoneResult.valid) return { valid: false, error: phoneResult.error };

  const campus = cleanText(input.campus, 120);
  const businessName = cleanText(input.businessName, 120);
  if (isOwner && businessName.length > 0 && businessName.length < 2) {
    return { valid: false, error: 'Hostel or business name must be at least 2 characters.' };
  }

  return {
    valid: true,
    error: null,
    data: {
      fullName: nameResult.value,
      email: emailResult.value,
      password: input.password,
      role,
      campus,
      phone: phoneResult.value,
      businessName: isOwner ? businessName : '',
    },
  };
}

export function validateLoginInput(input = {}) {
  const emailResult = validateEmail(input.email);
  if (!emailResult.valid) return { valid: false, error: emailResult.error };

  if (typeof input.password !== 'string' || input.password.length === 0) {
    return { valid: false, error: 'Please enter your password.' };
  }

  return {
    valid: true,
    error: null,
    data: {
      email: emailResult.value,
      password: input.password,
    },
  };
}

export function validateProfileUpdate(input = {}) {
  const allowedKeys = ['fullName', 'campus', 'phone', 'businessName'];
  const sanitized = {};

  if ('fullName' in input) {
    const nameResult = validateFullName(input.fullName);
    if (!nameResult.valid) return { valid: false, error: nameResult.error };
    sanitized.fullName = nameResult.value;
  }

  if ('campus' in input) {
    sanitized.campus = cleanText(input.campus, 120);
  }

  if ('phone' in input) {
    const phoneResult = validatePhone(input.phone, { required: false });
    if (!phoneResult.valid) return { valid: false, error: phoneResult.error };
    sanitized.phone = phoneResult.value;
  }

  if ('businessName' in input) {
    const businessName = cleanText(input.businessName, 120);
    if (businessName.length > 0 && businessName.length < 2) {
      return { valid: false, error: 'Business name must be at least 2 characters.' };
    }
    sanitized.businessName = businessName;
  }

  const filtered = {};
  for (const key of allowedKeys) {
    if (key in sanitized) filtered[key] = sanitized[key];
  }

  if (Object.keys(filtered).length === 0) {
    return { valid: false, error: 'No valid profile fields provided to update.' };
  }

  return { valid: true, error: null, data: filtered };
}

export function validateSafeHttpUrl(url) {
  const cleaned = cleanText(url, 500);
  if (!cleaned) return { valid: true, value: '', error: null };
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, value: '', error: 'Image URL must use http or https.' };
    }
    return { valid: true, value: parsed.toString(), error: null };
  } catch {
    return { valid: false, value: '', error: 'Please enter a valid image URL.' };
  }
}

export function validateHostelInput(input = {}) {
  const name = cleanText(input.name, 100);
  const area = cleanText(input.area, 120);
  const campus = cleanText(input.campus, 120);
  const distance = cleanText(input.distance, 60);
  const price = Number(input.price);
  const rooms = Number(input.rooms);
  const available = Number(input.available);
  const period = ALLOWED_PERIODS.includes(input.period) ? input.period : 'per session';
  const type = ALLOWED_ROOM_TYPES.includes(input.type) ? input.type : '';
  const tint = ALLOWED_TINTS.includes(input.tint) ? input.tint : 'sage';

  if (name.length < 2) return { valid: false, error: 'Hostel name must be at least 2 characters.' };
  if (area.length < 2) return { valid: false, error: 'Area/location must be at least 2 characters.' };
  if (campus.length < 2) return { valid: false, error: 'Please specify the nearby campus.' };
  if (distance.length < 2) return { valid: false, error: 'Please enter the walking/travel distance to campus.' };
  if (!Number.isFinite(price) || price <= 0 || price > 50_000_000) {
    return { valid: false, error: 'Price must be a positive number up to 50,000,000.' };
  }
  if (!Number.isInteger(rooms) || rooms < 1 || rooms > 1000) {
    return { valid: false, error: 'Total rooms must be a whole number between 1 and 1000.' };
  }
  if (!Number.isInteger(available) || available < 0 || available > rooms) {
    return { valid: false, error: 'Available spaces must be between 0 and total rooms.' };
  }
  if (!type) {
    return { valid: false, error: 'Please select a valid room type.' };
  }

  const rawAmenities = Array.isArray(input.amenities)
    ? input.amenities
    : typeof input.amenities === 'string'
      ? input.amenities.split(',')
      : [];
  const amenities = [...new Set(rawAmenities.map((item) => cleanText(item, 40)).filter(Boolean))].slice(0, 12);

  if (amenities.length === 0) {
    return { valid: false, error: 'Please include at least one amenity (e.g., Water, Wi-Fi).' };
  }

  const imageResult = validateSafeHttpUrl(input.image);
  if (!imageResult.valid) return { valid: false, error: imageResult.error };

  const phoneResult = validatePhone(input.contactPhone, { required: false });
  if (!phoneResult.valid) return { valid: false, error: phoneResult.error };

  const image = imageResult.value || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=85';
  const imageAlt = cleanText(input.imageAlt, 200) || `${name} student accommodation near ${campus}`;

  return {
    valid: true,
    error: null,
    data: {
      name,
      area,
      campus,
      distance,
      price,
      period,
      rooms,
      available,
      type,
      amenities,
      image,
      imageAlt,
      tint,
      contactPhone: phoneResult.value,
    },
  };
}

export function mapAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.';
    case 'auth/operation-not-allowed':
      return 'Email and password sign-in is disabled in Firebase Authentication. Enable the Email/Password provider in the Firebase console.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with letters and numbers.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting authentication service. Please check your connection.';
    case 'permission-denied':
      return 'You do not have permission to perform this action.';
    case 'storage/unauthorized':
      return 'Firebase Storage rejected this upload. Deploy the Storage rules and make sure you are signed in with the owner account.';
    case 'storage/bucket-not-found':
      return 'Firebase Storage bucket was not found. Enable Storage and check VITE_FIREBASE_STORAGE_BUCKET.';
    default:
      return error?.message && !String(error.message).includes('Firebase:')
        ? error.message
        : 'Unable to complete the request right now. Please try again.';
  }
}

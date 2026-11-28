import { describe, it, expect } from 'vitest';
import {
  validateRegistrationInput,
  validateLoginInput,
  validateProfileUpdate,
  validateHostelInput,
  mapAuthError,
} from '../utils/validation.js';

describe('validation utilities', () => {
  it('validates student registration and normalizes email', () => {
    const res = validateRegistrationInput({
      fullName: '  Ada Okafor  ',
      email: '  Ada.Okafor@School.EDU.NG ',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'student',
      campus: 'University of Lagos',
    });

    expect(res.valid).toBe(true);
    expect(res.data.email).toBe('ada.okafor@school.edu.ng');
    expect(res.data.fullName).toBe('Ada Okafor');
    expect(res.data.role).toBe('student');
    expect(res.data.businessName).toBe('');
  });

  it('rejects admin or arbitrary roles during self-registration', () => {
    const res = validateRegistrationInput({
      fullName: 'Hacker User',
      email: 'hacker@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'admin',
    });

    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/account type/i);
  });

  it('requires phone number for hostel owner registration', () => {
    const res = validateRegistrationInput({
      fullName: 'Chidi Landlord',
      email: 'chidi@hostels.ng',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'hostel_owner',
      phone: '',
    });

    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/phone number/i);
  });

  it('rejects weak passwords and mismatched confirmations', () => {
    expect(
      validateRegistrationInput({
        fullName: 'Ada',
        email: 'ada@test.com',
        password: 'passwordonly',
        confirmPassword: 'passwordonly',
        role: 'student',
      }).valid,
    ).toBe(false);

    expect(
      validateRegistrationInput({
        fullName: 'Ada',
        email: 'ada@test.com',
        password: 'Password123',
        confirmPassword: 'Password456',
        role: 'student',
      }).valid,
    ).toBe(false);
  });

  it('validates login input cleanly', () => {
    expect(validateLoginInput({ email: 'invalid', password: 'abc' }).valid).toBe(false);
    expect(validateLoginInput({ email: 'ada@test.com', password: '' }).valid).toBe(false);
    const ok = validateLoginInput({ email: 'ADA@test.com', password: 'secret' });
    expect(ok.valid).toBe(true);
    expect(ok.data.email).toBe('ada@test.com');
  });

  it('strips protected fields from profile updates', () => {
    const res = validateProfileUpdate({
      fullName: 'Ada Updated',
      role: 'admin',
      isVerifiedOwner: true,
      verificationStatus: 'verified',
      uid: 'other-uid',
    });

    expect(res.valid).toBe(true);
    expect(res.data).toEqual({ fullName: 'Ada Updated' });
    expect(res.data.role).toBeUndefined();
    expect(res.data.isVerifiedOwner).toBeUndefined();
  });

  it('validates hostel creation input and rejects unsafe URLs', () => {
    const badUrl = validateHostelInput({
      name: 'Emerald Lodge',
      area: 'Akoka, Lagos',
      campus: 'University of Lagos',
      distance: '6 min walk',
      price: 220000,
      rooms: 4,
      available: 2,
      type: 'Shared room',
      amenities: 'Water, Wi-Fi',
      image: 'javascript:alert(1)',
    });
    expect(badUrl.valid).toBe(false);

    const ok = validateHostelInput({
      name: 'Emerald Lodge',
      area: 'Akoka, Lagos',
      campus: 'University of Lagos',
      distance: '6 min walk',
      price: 220000,
      rooms: 4,
      available: 2,
      type: 'Shared room',
      amenities: 'Water, Wi-Fi, Water',
      image: 'https://example.com/room.jpg',
    });
    expect(ok.valid).toBe(true);
    expect(ok.data.amenities).toEqual(['Water', 'Wi-Fi']);
  });

  it('maps Firebase error codes without leaking raw internals', () => {
    expect(mapAuthError({ code: 'auth/invalid-credential' })).toMatch(/incorrect email or password/i);
    expect(mapAuthError({ code: 'unknown', message: 'Firebase: Error (auth/internal).' })).toMatch(
      /unable to complete/i,
    );
  });
});

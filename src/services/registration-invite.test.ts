import { describe, expect, it } from 'vitest';
import { isRegistrationEnabled, isRegistrationInviteConfigured, matchesRegistrationInvite, MIN_REGISTRATION_INVITE_LENGTH } from './registration-invite';

const inviteCode = 'a'.repeat(MIN_REGISTRATION_INVITE_LENGTH);

describe('registration invite code', () => {
  it('is enabled only for a sufficiently long configured code', () => {
    expect(isRegistrationInviteConfigured(undefined)).toBe(false);
    expect(isRegistrationInviteConfigured('short')).toBe(false);
    expect(isRegistrationInviteConfigured(inviteCode)).toBe(true);
  });

  it('keeps account creation disabled in production even when an invite code exists', () => {
    expect(isRegistrationEnabled('production', inviteCode)).toBe(false);
    expect(isRegistrationEnabled('preview', inviteCode)).toBe(true);
    expect(isRegistrationEnabled('preview', undefined)).toBe(false);
  });

  it('matches the configured code without depending on its raw length', () => {
    expect(matchesRegistrationInvite(inviteCode, inviteCode)).toBe(true);
    expect(matchesRegistrationInvite('wrong', inviteCode)).toBe(false);
    expect(matchesRegistrationInvite(inviteCode, 'too-short')).toBe(false);
  });
});

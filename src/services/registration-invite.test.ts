import { describe, expect, it } from 'vitest';
import { isRegistrationInviteConfigured, matchesRegistrationInvite, MIN_REGISTRATION_INVITE_LENGTH } from './registration-invite';

const inviteCode = 'a'.repeat(MIN_REGISTRATION_INVITE_LENGTH);

describe('registration invite code', () => {
  it('is enabled only for a sufficiently long configured code', () => {
    expect(isRegistrationInviteConfigured(undefined)).toBe(false);
    expect(isRegistrationInviteConfigured('short')).toBe(false);
    expect(isRegistrationInviteConfigured(inviteCode)).toBe(true);
  });

  it('matches the configured code without depending on its raw length', () => {
    expect(matchesRegistrationInvite(inviteCode, inviteCode)).toBe(true);
    expect(matchesRegistrationInvite('wrong', inviteCode)).toBe(false);
    expect(matchesRegistrationInvite(inviteCode, 'too-short')).toBe(false);
  });
});

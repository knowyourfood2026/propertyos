import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decryptPii,
  encryptPii,
  hashPassword,
  verifyPassword,
} from '../src/common/crypto/crypto.util';
import { signAccessToken, verifyAccessToken } from '../src/common/auth/jwt.util';
import { RoleCode } from '@propertyos/types';

test('scrypt password hashing & verification', () => {
  const hash = hashPassword('CorrectHorseBatteryStaple!');
  assert.equal(verifyPassword('CorrectHorseBatteryStaple!', hash), true);
  assert.equal(verifyPassword('WrongPassword', hash), false);
});

test('AES-256-GCM PII encryption round-trip', () => {
  const ssn = '123-45-6789';
  const encrypted = encryptPii(ssn);
  assert.notEqual(encrypted, ssn);
  assert.equal(decryptPii(encrypted), ssn);
});

test('JWT signing, verification, and tamper rejection', () => {
  const token = signAccessToken({
    sub: 'user-1',
    email: 'admin@abchomes.local',
    isSuperAdmin: false,
    orgId: 'org-1',
    membershipId: 'mem-1',
    roleCode: RoleCode.COMPANY_ADMIN,
    permissions: ['property:read'],
  });
  const payload = verifyAccessToken(token);
  assert.ok(payload);
  assert.equal(payload.orgId, 'org-1');

  const tampered = token.slice(0, -4) + 'XXXX';
  assert.equal(verifyAccessToken(tampered), null);
});

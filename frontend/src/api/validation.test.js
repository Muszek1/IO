import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  collectErrors,
  validateEmail,
  validateExistingPassword,
  validateLogin,
  validateName,
  validateNewPassword
} from './validation.js';

const ok = (msg) => assert.equal(msg, '');
const bad = (msg) => assert.notEqual(msg, '');

test('login mirrors backend pattern', () => {
  ok(validateLogin('Anna.Nowak'));
  ok(validateLogin('  a_b-c  '));
  bad(validateLogin('ab'));
  bad(validateLogin('a'.repeat(65)));
  bad(validateLogin('anna nowak'));
  bad(validateLogin('żaneta'));
});

test('email mirrors backend pattern', () => {
  ok(validateEmail('Anna.Nowak@example.org'));
  bad(validateEmail('anna@localhost'));
  bad(validateEmail('anna..nowak@example.org'));
  bad(validateEmail('anna@-example.org'));
  bad(validateEmail(`${'a'.repeat(65)}@example.org`));
  bad(validateEmail('zażółć@example.org'));
  bad(validateEmail(''));
});

test('names count code points and reject control characters', () => {
  ok(validateName('Żaneta'));
  ok(validateName('😀'.repeat(100)));
  bad(validateName('😀'.repeat(101)));
  bad(validateName('   '));
  bad(validateName('An\u0007na'));
  bad(validateName('An\ud800na'));
});

test('new password: >= 15 code points and <= 72 UTF-8 bytes', () => {
  ok(validateNewPassword('a'.repeat(15)));
  ok(validateNewPassword('a'.repeat(72)));
  bad(validateNewPassword('a'.repeat(14)));
  bad(validateNewPassword('a'.repeat(73)));
  ok(validateNewPassword('ż'.repeat(36))); // 72 bytes
  bad(validateNewPassword('ż'.repeat(37))); // 74 bytes, 37 characters
  bad(validateNewPassword('😀'.repeat(14))); // 28 UTF-16 units, but 14 code points
  bad(validateNewPassword(`${'a'.repeat(15)}\u0000`));
});

test('existing password has no minimum length', () => {
  ok(validateExistingPassword('x'));
  bad(validateExistingPassword(''));
  bad(validateExistingPassword('ż'.repeat(37)));
});

test('collectErrors keeps only failing fields', () => {
  assert.deepEqual(
    Object.keys(
      collectErrors({ login: 'ok_login', email: 'bad' }, { login: validateLogin, email: validateEmail })
    ),
    ['email']
  );
});

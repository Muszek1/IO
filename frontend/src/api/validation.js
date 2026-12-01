// Odwzorowanie reguł z UserValidation.java, żeby błąd wskazać przy konkretnym polu.
// Backend zwraca przy 400 jeden komunikat bez nazwy pola i pozostaje źródłem prawdy.
// shortcut: trim() usuwa nieco inny zestaw białych znaków niż Java strip() (np. NBSP); serwer i tak waliduje ponownie.

const LOGIN = /^[a-zA-Z0-9._-]{3,64}$/;
const ATOM = "[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+";
const LABEL = '[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?';
const EMAIL = new RegExp(`^${ATOM}(?:\\.${ATOM})*@${LABEL}(?:\\.${LABEL})+$`);
const ONLY_SPACES = /^[\p{Zs}\p{Zl}\p{Zp}]*$/u;
const ISO_CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const MAX_PASSWORD_BYTES = 72;

const codePoints = (value) => [...value].length;
const utf8Bytes = (value) => new TextEncoder().encode(value).length;

export function validateLogin(value) {
  return LOGIN.test(value.trim())
    ? ''
    : 'Login: 3–64 znaki — litery ASCII, cyfry, kropki, myślniki lub podkreślenia.';
}

export function validateEmail(value) {
  const email = value.trim();
  if (!email) return 'Podaj adres e-mail.';
  return email.length <= 254 && email.indexOf('@') <= 64 && EMAIL.test(email)
    ? ''
    : 'Niepoprawny adres e-mail.';
}

export function validateName(value) {
  const name = value.trim();
  if (ONLY_SPACES.test(name)) return 'To pole jest wymagane.';
  if (codePoints(name) > 100) return 'Maksymalnie 100 znaków.';
  if (ISO_CONTROL.test(name) || !name.isWellFormed()) {
    return 'Pole zawiera niedozwolone znaki.';
  }
  return '';
}

// Hasło podawane przy logowaniu lub jako obecne hasło: bez minimum długości.
export function validateExistingPassword(value) {
  if (!value) return 'Podaj hasło.';
  if (value.includes('\u0000') || !value.isWellFormed()) {
    return 'Hasło zawiera niedozwolone znaki.';
  }
  if (utf8Bytes(value) > MAX_PASSWORD_BYTES) return 'Hasło jest za długie.';
  return '';
}

export function validateNewPassword(value) {
  if (!value) return 'Podaj hasło.';
  if (value.includes('\u0000') || !value.isWellFormed()) {
    return 'Hasło zawiera niedozwolone znaki.';
  }
  if (codePoints(value) < 15) return 'Hasło musi mieć co najmniej 15 znaków.';
  if (utf8Bytes(value) > MAX_PASSWORD_BYTES) {
    return 'Hasło może mieć najwyżej 72 bajty (znaki spoza ASCII zajmują 2–4 bajty).';
  }
  return '';
}

// rules: { pole: (wartość) => komunikat | '' } → obiekt tylko z błędnymi polami
export function collectErrors(values, rules) {
  const errors = {};
  for (const [field, rule] of Object.entries(rules)) {
    const message = rule(values[field] ?? '');
    if (message) errors[field] = message;
  }
  return errors;
}

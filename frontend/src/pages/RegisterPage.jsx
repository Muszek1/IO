import React from 'react';
import { accountsApi } from '../api/accountsApi.js';
import FormField from '../components/FormField.jsx';
import { useFormState } from '../components/useFormState.js';
import {
  collectErrors,
  validateEmail,
  validateLogin,
  validateName,
  validateNewPassword
} from '../api/validation.js';

const RULES = {
  login: validateLogin,
  firstName: validateName,
  lastName: validateName,
  email: validateEmail,
  password: validateNewPassword
};

export default function RegisterPage({ onRegistered }) {
  const form = useFormState({
    login: '',
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    passwordRepeat: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    form.setErrorMessage('');

    const errors = collectErrors(form.values, RULES);
    if (!errors.password && form.values.password !== form.values.passwordRepeat) {
      errors.passwordRepeat = 'Hasła nie są identyczne.';
    }
    form.setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    form.setSubmitting(true);
    try {
      const { passwordRepeat: _repeat, ...payload } = form.values;
      onRegistered(await accountsApi.register(payload));
    } catch (err) {
      form.setErrorMessage(
        err.status === 409
          ? 'Login lub adres e-mail jest już zajęty. Wybierz inne dane.'
          : err.message
      );
      form.setSubmitting(false);
    }
  };

  return (
    <div className="modal modal-narrow auth-card">
      <div className="modal-header">
        <h2>Utwórz konto</h2>
      </div>

      <form onSubmit={handleSubmit} className="modal-body" noValidate>
        {form.errorMessage && <div className="alert alert-error">{form.errorMessage}</div>}

        <FormField
          label="Login *"
          autoComplete="username"
          placeholder="np. anna.nowak"
          hint="3–64 znaki: litery ASCII, cyfry, kropki, myślniki, podkreślenia."
          {...form.fieldProps('login')}
        />

        <div className="form-row">
          <FormField label="Imię *" autoComplete="given-name" {...form.fieldProps('firstName')} />
          <FormField label="Nazwisko *" autoComplete="family-name" {...form.fieldProps('lastName')} />
        </div>

        <FormField
          label="Adres e-mail *"
          type="email"
          autoComplete="email"
          placeholder="np. anna.nowak@uczelnia.edu.pl"
          {...form.fieldProps('email')}
        />

        <div className="form-row">
          <FormField
            label="Hasło *"
            type="password"
            autoComplete="new-password"
            hint="Co najmniej 15 znaków."
            {...form.fieldProps('password')}
          />
          <FormField
            label="Powtórz hasło *"
            type="password"
            autoComplete="new-password"
            {...form.fieldProps('passwordRepeat')}
          />
        </div>

        <p className="form-note">
          Nowe konto otrzymuje rolę uczestnika. Inne role nadaje administrator.
        </p>

        <div className="modal-footer">
          <a className="btn btn-secondary" href="#/login">
            Mam już konto
          </a>
          <button type="submit" className="btn btn-primary" disabled={form.submitting}>
            {form.submitting ? 'Tworzenie konta...' : 'Zarejestruj się'}
          </button>
        </div>
      </form>
    </div>
  );
}

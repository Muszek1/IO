import React, { useState } from 'react';
import { accountsApi } from '../api/accountsApi.js';
import FormField from '../components/FormField.jsx';
import {
  collectErrors,
  validateEmail,
  validateLogin,
  validateName,
  validateNewPassword
} from '../api/validation.js';

const EMPTY_FORM = {
  login: '',
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  passwordRepeat: ''
};

const RULES = {
  login: validateLogin,
  firstName: validateName,
  lastName: validateName,
  email: validateEmail,
  password: validateNewPassword
};

export default function RegisterPage({ onRegistered }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors(({ [name]: _removed, ...rest }) => rest);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const errors = collectErrors(form, RULES);
    if (!errors.password && form.password !== form.passwordRepeat) {
      errors.passwordRepeat = 'Hasła nie są identyczne.';
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const { passwordRepeat: _repeat, ...payload } = form;
      const profile = await accountsApi.register(payload);
      setForm(EMPTY_FORM);
      onRegistered(profile);
    } catch (err) {
      setErrorMessage(
        err.status === 409
          ? 'Login lub adres e-mail jest już zajęty. Wybierz inne dane.'
          : err.message
      );
    } finally {
      setSubmitting(false);
    }
  };

  const field = (id, props) => (
    <FormField
      id={id}
      value={form[id]}
      onChange={handleChange}
      error={fieldErrors[id]}
      disabled={submitting}
      {...props}
    />
  );

  return (
    <div className="modal auth-card">
      <div className="modal-header">
        <h2>Utwórz konto</h2>
      </div>

      <form onSubmit={handleSubmit} className="modal-body" noValidate>
        {errorMessage && <div className="alert alert-error">{errorMessage}</div>}

        {field('login', {
          label: 'Login *',
          autoComplete: 'username',
          placeholder: 'np. anna.nowak',
          hint: '3–64 znaki: litery ASCII, cyfry, kropki, myślniki, podkreślenia.'
        })}

        <div className="form-row">
          {field('firstName', { label: 'Imię *', autoComplete: 'given-name' })}
          {field('lastName', { label: 'Nazwisko *', autoComplete: 'family-name' })}
        </div>

        {field('email', {
          label: 'Adres e-mail *',
          type: 'email',
          autoComplete: 'email',
          placeholder: 'np. anna.nowak@uczelnia.edu.pl'
        })}

        <div className="form-row">
          {field('password', {
            label: 'Hasło *',
            type: 'password',
            autoComplete: 'new-password',
            hint: 'Co najmniej 15 znaków.'
          })}
          {field('passwordRepeat', {
            label: 'Powtórz hasło *',
            type: 'password',
            autoComplete: 'new-password'
          })}
        </div>

        <p className="form-note">
          Nowe konto otrzymuje rolę uczestnika. Inne role nadaje administrator.
        </p>

        <div className="modal-footer">
          <a className="btn btn-secondary" href="#/login">
            Mam już konto
          </a>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Tworzenie konta...' : 'Zarejestruj się'}
          </button>
        </div>
      </form>
    </div>
  );
}

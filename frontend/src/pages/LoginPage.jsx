import React, { useState } from 'react';
import { useAuth } from '../auth/AuthProvider.jsx';
import FormField from '../components/FormField.jsx';

export default function LoginPage({ initialLogin = '' }) {
  const { signIn, notice } = useAuth();
  const [form, setForm] = useState({ login: initialLogin, password: '' });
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
    const errors = {};
    if (!form.login.trim()) errors.login = 'Podaj login.';
    if (!form.password) errors.password = 'Podaj hasło.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await signIn(form.login, form.password);
    } catch (err) {
      setErrorMessage(
        err.status === 401 ? 'Nieprawidłowy login lub hasło.' : err.message
      );
      setForm((prev) => ({ ...prev, password: '' }));
      setSubmitting(false);
    }
  };

  return (
    <>
      {notice && (
        <div className={`alert alert-${notice.type} auth-alert`} role="status">
          {notice.text}
        </div>
      )}
      <div className="modal auth-card">
        <div className="modal-header">
          <h2>Zaloguj się</h2>
        </div>

        <form onSubmit={handleSubmit} className="modal-body" noValidate>
          {errorMessage && (
            <div className="alert alert-error" role="alert">
              {errorMessage}
            </div>
          )}

          <FormField
            id="login"
            label="Login"
            autoComplete="username"
            value={form.login}
            onChange={handleChange}
            error={fieldErrors.login}
            disabled={submitting}
          />
          <FormField
            id="password"
            label="Hasło"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={handleChange}
            error={fieldErrors.password}
            disabled={submitting}
          />

          <div className="modal-footer">
            <a className="btn btn-secondary" href="#/register">
              Utwórz konto
            </a>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Logowanie...' : 'Zaloguj się'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

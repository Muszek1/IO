import React from 'react';
import { accountsApi } from '../api/accountsApi.js';
import {
  collectErrors,
  validateEmail,
  validateExistingPassword,
  validateLogin,
  validateName,
  validateNewPassword
} from '../api/validation.js';
import { useAuth } from '../auth/AuthProvider.jsx';
import { navigate } from '../auth/navigation.js';
import FormField from '../components/FormField.jsx';
import Modal from '../components/Modal.jsx';
import { useFormState } from '../components/useFormState.js';

function FormFooter({ onClose, submitting, label }) {
  return (
    <div className="modal-footer">
      <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
        Anuluj
      </button>
      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? 'Zapisywanie...' : label}
      </button>
    </div>
  );
}

// Wspólny przebieg: walidacja lokalna → żądanie → komunikat. 401/403 obsługuje withSession.
async function submitForm(form, rules, send, conflictMessage) {
  form.setErrorMessage('');
  const errors = collectErrors(form.values, rules);
  form.setFieldErrors(errors);
  if (Object.keys(errors).length > 0) return false;

  form.setSubmitting(true);
  try {
    await send();
    return true;
  } catch (err) {
    form.setErrorMessage(err.status === 409 ? conflictMessage : err.message);
    form.setSubmitting(false);
    return false;
  }
}

export function EditProfileModal({ onClose, onSaved }) {
  const { profile, withSession, refreshProfile } = useAuth();
  const form = useFormState({
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const saved = await submitForm(
      form,
      { firstName: validateName, lastName: validateName, email: validateEmail },
      () => withSession((sid) => accountsApi.updateProfile(sid, form.values)),
      'Ten adres e-mail jest używany przez inne konto.'
    );
    if (saved) {
      await refreshProfile().catch(() => {});
      onSaved('Zapisano dane profilu.');
    }
  };

  return (
    <Modal title="Edytuj dane" onClose={onClose}>
      <form onSubmit={handleSubmit} className="modal-body" noValidate>
        {form.errorMessage && <div className="alert alert-error">{form.errorMessage}</div>}
        <div className="form-row">
          <FormField label="Imię *" autoComplete="given-name" autoFocus {...form.fieldProps('firstName')} />
          <FormField label="Nazwisko *" autoComplete="family-name" {...form.fieldProps('lastName')} />
        </div>
        <FormField label="Adres e-mail *" type="email" autoComplete="email" {...form.fieldProps('email')} />
        <FormFooter onClose={onClose} submitting={form.submitting} label="Zapisz zmiany" />
      </form>
    </Modal>
  );
}

export function ChangeLoginModal({ onClose, onSaved }) {
  const { profile, withSession, refreshProfile } = useAuth();
  const form = useFormState({ newLogin: profile.login });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const saved = await submitForm(
      form,
      { newLogin: validateLogin },
      () => withSession((sid) => accountsApi.changeLogin(sid, form.values.newLogin)),
      'Ten login jest zajęty.'
    );
    if (saved) {
      await refreshProfile().catch(() => {});
      onSaved('Zmieniono login. Użyj go przy kolejnym logowaniu.');
    }
  };

  return (
    <Modal title="Zmień login" onClose={onClose}>
      <form onSubmit={handleSubmit} className="modal-body" noValidate>
        {form.errorMessage && <div className="alert alert-error">{form.errorMessage}</div>}
        <FormField
          label="Nowy login *"
          autoComplete="username"
          autoFocus
          hint="3–64 znaki: litery ASCII, cyfry, kropki, myślniki, podkreślenia. Bieżąca sesja pozostaje aktywna."
          {...form.fieldProps('newLogin')}
        />
        <FormFooter onClose={onClose} submitting={form.submitting} label="Zmień login" />
      </form>
    </Modal>
  );
}

export function ChangePasswordModal({ onClose }) {
  const { profile, session, endSession, refreshProfile } = useAuth();
  const form = useFormState({ oldPassword: '', newPassword: '', newPasswordRepeat: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const rules = { oldPassword: validateExistingPassword, newPassword: validateNewPassword };
    const { values } = form;
    if (values.newPassword !== values.newPasswordRepeat) {
      rules.newPasswordRepeat = () => 'Hasła nie są identyczne.';
    }
    // Bez withSession: 401 może tu oznaczać błędne stare hasło przy nadal ważnej sesji.
    const changed = await submitForm(form, rules, async () => {
      try {
        await accountsApi.changePassword(session.sessionId, values.oldPassword, values.newPassword);
      } catch (err) {
        if (err.status !== 401) throw err;
        try {
          await refreshProfile(); // 401 tutaj kończy sesję w AuthProvider
        } catch (checkErr) {
          if (checkErr.status === 401) throw checkErr;
          throw new Error('Nie udało się ustalić, czy sesja jest nadal ważna. Spróbuj ponownie.');
        }
        form.setFieldErrors({ oldPassword: 'Nieprawidłowe obecne hasło.' });
        throw new Error('Hasło nie zostało zmienione.');
      }
    });
    if (changed) {
      // Backend unieważnił wszystkie sesje konta, również bieżącą.
      endSession({
        type: 'success',
        text: 'Hasło zostało zmienione, a wszystkie sesje zakończone. Zaloguj się nowym hasłem.',
        login: profile.login
      });
      navigate('login');
    }
  };

  return (
    <Modal title="Zmień hasło" onClose={onClose}>
      <form onSubmit={handleSubmit} className="modal-body" noValidate>
        {form.errorMessage && <div className="alert alert-error">{form.errorMessage}</div>}
        <FormField
          label="Obecne hasło *"
          type="password"
          autoComplete="current-password"
          autoFocus
          {...form.fieldProps('oldPassword')}
        />
        <div className="form-row">
          <FormField
            label="Nowe hasło *"
            type="password"
            autoComplete="new-password"
            hint="Co najmniej 15 znaków."
            {...form.fieldProps('newPassword')}
          />
          <FormField
            label="Powtórz nowe hasło *"
            type="password"
            autoComplete="new-password"
            {...form.fieldProps('newPasswordRepeat')}
          />
        </div>
        <p className="form-note">
          Po zmianie hasła wszystkie sesje tego konta zostaną zakończone i trzeba będzie zalogować się
          ponownie.
        </p>
        <FormFooter onClose={onClose} submitting={form.submitting} label="Zmień hasło" />
      </form>
    </Modal>
  );
}

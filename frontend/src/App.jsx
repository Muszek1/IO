import React, { useState } from 'react';
import RegisterPage from './pages/RegisterPage.jsx';

export default function App() {
  const [feedback, setFeedback] = useState('');

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <div>
            <div className="brand-row">
              <span className="brand-logo">EduEvent</span>
              <span className="module-pill">Moduł 1 · Konta i role</span>
            </div>
            <p className="subtitle">
              Rejestracja, logowanie i zarządzanie kontami użytkowników
            </p>
          </div>
        </div>
      </header>

      <main className="container main-content">
        {feedback && <div className="alert alert-success auth-alert">{feedback}</div>}
        <RegisterPage
          onRegistered={(profile) =>
            setFeedback(`Utworzono konto „${profile.login}”. Możesz się zalogować.`)
          }
        />
      </main>
    </div>
  );
}

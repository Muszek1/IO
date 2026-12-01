import React from 'react';
import { useAuth } from '../auth/AuthProvider.jsx';
import RoleBadge from '../components/RoleBadge.jsx';

const dateFormat = new Intl.DateTimeFormat('pl-PL', {
  dateStyle: 'long',
  timeStyle: 'short'
});

export default function ProfilePage() {
  const { profile, session } = useAuth();

  return (
    <section className="panel">
      <div className="panel-header">
        <div className="details-title-wrap">
          <h2 className="event-title">
            {profile.firstName} {profile.lastName}
          </h2>
          <RoleBadge role={profile.role} />
        </div>
      </div>

      <div className="details-grid">
        <div>
          <span className="detail-label">Login</span>
          <p className="detail-value">{profile.login}</p>
        </div>
        <div>
          <span className="detail-label">Adres e-mail</span>
          <p className="detail-value">{profile.email}</p>
        </div>
        <div>
          <span className="detail-label">Sesja ważna do</span>
          <p className="detail-value">
            {dateFormat.format(new Date(session.expiresAt))}
          </p>
        </div>
        <div>
          <span className="detail-label">ID konta</span>
          <p className="detail-value detail-mono">{profile.id}</p>
        </div>
      </div>
    </section>
  );
}

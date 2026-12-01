import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { eventsApi } from '../api/eventsApi.js';
import StatusBadge from '../components/StatusBadge.jsx';
import EventFormModal from '../components/EventFormModal.jsx';
import EventDetailsModal from '../components/EventDetailsModal.jsx';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'Wszystkie' },
  { key: 'DRAFT', label: 'Szkice' },
  { key: 'PUBLISHED', label: 'Opublikowane' },
  { key: 'ARCHIVED', label: 'Zarchiwizowane' }
];

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [eventsData, categoriesData] = await Promise.all([
        eventsApi.getMyEvents(),
        eventsApi.getCategories()
      ]);
      setEvents(eventsData || []);
      setCategories(categoriesData || []);
    } catch (err) {
      setError(err.message || 'Nie udało się pobrać danych z backendu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showFeedback = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4000);
  };

  const stats = useMemo(() => {
    return {
      all: events.length,
      draft: events.filter((e) => e.status === 'DRAFT').length,
      published: events.filter((e) => e.status === 'PUBLISHED').length,
      archived: events.filter((e) => e.status === 'ARCHIVED').length
    };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (statusFilter !== 'ALL' && ev.status !== statusFilter) return false;
      if (!q) return true;
      return (
        ev.title?.toLowerCase().includes(q) ||
        ev.location?.toLowerCase().includes(q) ||
        ev.category?.name?.toLowerCase().includes(q) ||
        ev.speaker?.toLowerCase().includes(q)
      );
    });
  }, [events, statusFilter, searchQuery]);

  const handleOpenCreate = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (ev) => {
    setSelectedEvent(null);
    setEditingEvent(ev);
    setFormOpen(true);
  };

  const handleOpenDetails = async (ev) => {
    try {
      const fresh = await eventsApi.getEventById(ev.id);
      setSelectedEvent(fresh);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFormSubmit = async (payload) => {
    if (editingEvent) {
      await eventsApi.updateEvent(editingEvent.id, payload);
      showFeedback('Zapisano zmiany wydarzenia.');
    } else {
      await eventsApi.createEvent(payload);
      showFeedback('Utworzono nowe wydarzenie.');
    }
    setFormOpen(false);
    setEditingEvent(null);
    await loadData();
  };

  const handlePublish = async (ev) => {
    setError('');
    try {
      const updated = await eventsApi.publishEvent(ev.id);
      showFeedback(`Wydarzenie "${updated.title}" zostało opublikowane.`);
      if (selectedEvent?.id === ev.id) setSelectedEvent(updated);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleArchive = async (ev) => {
    setError('');
    try {
      const updated = await eventsApi.archiveEvent(ev.id);
      showFeedback(`Wydarzenie "${updated.title}" zostało zarchiwizowane.`);
      if (selectedEvent?.id === ev.id) setSelectedEvent(updated);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (ev) => {
    const confirmed = window.confirm(
      `Czy na pewno chcesz usunąć wydarzenie "${ev.title}"?`
    );
    if (!confirmed) return;

    setError('');
    try {
      await eventsApi.deleteEvent(ev.id);
      showFeedback(`Usunięto wydarzenie "${ev.title}".`);
      if (selectedEvent?.id === ev.id) setSelectedEvent(null);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <div>
            <div className="brand-row">
              <span className="brand-logo">EduEvent</span>
              <span className="module-pill">Moduł 2 · Panel Organizatora</span>
            </div>
            <p className="subtitle">
              Zarządzanie cyklem życia akademickich wydarzeń edukacyjnych i
              naukowych
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenCreate}
          >
            + Nowe wydarzenie
          </button>
        </div>
      </header>

      <main className="container main-content">
        <section className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Wszystkie</span>
            <strong className="stat-value">{stats.all}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Szkice</span>
            <strong className="stat-value stat-draft">{stats.draft}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Opublikowane</span>
            <strong className="stat-value stat-published">
              {stats.published}
            </strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Zarchiwizowane</span>
            <strong className="stat-value stat-archived">
              {stats.archived}
            </strong>
          </div>
        </section>

        {feedback && <div className="alert alert-success">{feedback}</div>}
        {error && (
          <div className="alert alert-error alert-row">
            <span>{error}</span>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={loadData}
            >
              Odśwież
            </button>
          </div>
        )}

        <section className="toolbar">
          <div className="tabs">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`tab ${statusFilter === f.key ? 'tab-active' : ''}`}
                onClick={() => setStatusFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            className="search-input"
            placeholder="Szukaj po tytule, miejscu, kategorii..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </section>

        {loading ? (
          <div className="empty-state">Ładowanie wydarzeń...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="empty-state">
            <p>Brak wydarzeń spełniających wybrane kryteria.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenCreate}
            >
              Utwórz pierwsze wydarzenie
            </button>
          </div>
        ) : (
          <div className="events-grid">
            {filteredEvents.map((ev) => {
              const isDraft = ev.status === 'DRAFT';
              const isPublished = ev.status === 'PUBLISHED';
              const isArchived = ev.status === 'ARCHIVED';
              const fillPercent =
                ev.capacity > 0
                  ? Math.min(
                      100,
                      Math.round((ev.registeredCount / ev.capacity) * 100)
                    )
                  : 0;

              return (
                <article key={ev.id} className="event-card">
                  <div className="event-card-header">
                    <span className="category-tag">
                      {ev.category?.name || 'Bez kategorii'}
                    </span>
                    <StatusBadge status={ev.status} />
                  </div>

                  <h3 className="event-title">{ev.title}</h3>

                  <ul className="event-meta">
                    <li>
                      <strong>Termin:</strong> {ev.date}, {ev.time?.slice(0, 5)}{' '}
                      ({ev.durationMinutes} min)
                    </li>
                    <li>
                      <strong>Miejsce:</strong> {ev.location}
                    </li>
                    {ev.speaker && (
                      <li>
                        <strong>Prowadzący:</strong> {ev.speaker}
                      </li>
                    )}
                  </ul>

                  <div className="seats-box">
                    <div className="seats-row">
                      <span>Zapisani uczestnicy</span>
                      <span>
                        <strong>{ev.registeredCount}</strong> / {ev.capacity}
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${fillPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="event-actions">
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => handleOpenDetails(ev)}
                    >
                      Szczegóły
                    </button>

                    {!isArchived && (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleOpenEdit(ev)}
                      >
                        Edytuj
                      </button>
                    )}

                    {isDraft && (
                      <button
                        type="button"
                        className="btn btn-sm btn-success"
                        onClick={() => handlePublish(ev)}
                      >
                        Opublikuj
                      </button>
                    )}

                    {isPublished && (
                      <button
                        type="button"
                        className="btn btn-sm btn-warning"
                        onClick={() => handleArchive(ev)}
                      >
                        Archiwizuj
                      </button>
                    )}

                    {!isArchived && (
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDelete(ev)}
                      >
                        Usuń
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <EventFormModal
        isOpen={formOpen}
        initialEvent={editingEvent}
        categories={categories}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <EventDetailsModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onEdit={handleOpenEdit}
        onPublish={handlePublish}
        onArchive={handleArchive}
        onDelete={handleDelete}
      />
    </div>
  );
}

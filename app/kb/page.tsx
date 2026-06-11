'use client';

import { useState, useEffect } from 'react';
import type { KnowledgeBaseEntry } from '../../lib/types';

const KB_CATEGORIES = [
  'All',
  'Company Overview',
  'Technical Architecture',
  'Pricing & Terms',
  'Case Studies',
  'General'
];

export default function KBPage() {
  const [entries, setEntries] = useState<KnowledgeBaseEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Create / Edit modal state
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<Partial<KnowledgeBaseEntry> | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchEntries = async (query = '', cat = 'All') => {
    try {
      setLoading(true);
      let url = '/api/kb';
      const params = new URLSearchParams();
      if (query) params.append('query', query);
      if (cat && cat !== 'All') params.append('category', cat);
      
      const paramString = params.toString();
      if (paramString) url += `?${paramString}`;

      const res = await fetch(url);
      const data = await res.json();
      setEntries(data.entries || []);
    } catch (err) {
      console.error('Failed to load KB entries', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries(searchQuery, selectedCategory);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEntries(searchQuery, selectedCategory);
  };

  const handleOpenCreate = () => {
    setEditingEntry({
      title: '',
      content: '',
      category: 'General',
      tags: [],
    });
    setFormError('');
    setShowForm(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry?.title?.trim() || !editingEntry?.content?.trim()) {
      setFormError('Title and Content are required.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const res = await fetch('/api/kb', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingEntry),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save entry');
      }

      setShowForm(false);
      setEditingEntry(null);
      fetchEntries(searchQuery, selectedCategory);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save entry');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) return;

    try {
      const res = await fetch(`/api/kb/${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete entry');
      }

      fetchEntries(searchQuery, selectedCategory);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  return (
    <div className="page-wrapper">
      <div className="container" style={{ padding: '40px 24px 80px' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 40, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 className="display-md" style={{ marginBottom: 8 }}>Knowledge Base</h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              Store technical architectures, company background, and billing guidelines. AI references this base when drafting proposals.
            </p>
          </div>
          <button onClick={handleOpenCreate} className="btn btn-primary" id="add-kb-btn">
            ✦ Add New Entry
          </button>
        </div>

        {/* Search & Filter bar */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 32, flexWrap: 'wrap', alignItems: 'center' }}>
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 8, flex: 1, minWidth: 280 }}>
            <input
              type="text"
              className="form-control"
              placeholder="Search by keywords (e.g. pos, security, aws)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-secondary" style={{ padding: '0 20px' }}>
              Search
            </button>
          </form>
          
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {KB_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`btn btn-sm ${selectedCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* KB Entries grid */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card" style={{ height: 200 }}>
                <div className="skeleton" style={{ height: 18, width: '60%', borderRadius: 4, marginBottom: 12 }} />
                <div className="skeleton" style={{ height: 14, width: '100%', borderRadius: 4, marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 14, width: '90%', borderRadius: 4, marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 14, width: '40%', borderRadius: 4 }} />
              </div>
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 24px', border: '1px dashed var(--border)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>📂</div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: 8, fontFamily: 'var(--font-display)' }}>No entries found</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 20 }}>
              {searchQuery ? 'Try matching different keywords.' : 'Add your first background document to standardise drafts.'}
            </p>
            <button onClick={handleOpenCreate} className="btn btn-primary btn-sm">
              Add entry
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 }}>
            {entries.map((entry) => (
              <article key={entry.id} className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', margin: 0 }}>
                    {entry.title}
                  </h3>
                  <span className="badge badge-primary" style={{ fontSize: '0.65rem', textTransform: 'capitalize' }}>
                    {entry.category}
                  </span>
                </div>

                <p style={{
                  fontSize: '0.875rem', color: 'var(--text-secondary)',
                  lineHeight: 1.6, flex: 1, whiteSpace: 'pre-line',
                  overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical',
                  marginBottom: 16
                }}>
                  {entry.content}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 16 }}>
                  {entry.tags.map(t => (
                    <span key={t} className="badge badge-muted" style={{ fontSize: '0.65rem' }}>#{t}</span>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 'auto' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Added: {new Date(entry.created_at).toLocaleDateString()}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setEditingEntry(entry);
                        setFormError('');
                        setShowForm(true);
                      }}
                    >
                      ✏️ Edit
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--error)' }}
                      onClick={() => handleDeleteEntry(entry.id)}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Modal Entry Form */}
        {showForm && editingEntry && (
          <div
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              zIndex: 1000, padding: 24, backdropFilter: 'blur(8px)',
            }}
            onClick={() => setShowForm(false)}
          >
            <form
              onSubmit={handleSaveEntry}
              style={{
                background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)',
                border: '1px solid var(--border-strong)', maxWidth: 640,
                width: '100%', padding: 32, maxHeight: '90vh', overflow: 'auto',
                boxShadow: 'var(--shadow-lg)', display: 'flex', flexDirection: 'column', gap: 16
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', margin: 0 }}>
                  {editingEntry.id ? 'Edit Knowledge Base Entry' : 'Create Knowledge Base Entry'}
                </h2>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>✕</button>
              </div>

              {formError && (
                <div style={{ padding: 10, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 'var(--radius-md)', color: 'var(--error)', fontSize: '0.8rem' }}>
                  ⚠️ {formError}
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="kb-title">Title *</label>
                <input
                  id="kb-title"
                  type="text"
                  className="form-control"
                  placeholder="e.g. AWS Multi-Region Deployment Architecture"
                  value={editingEntry.title || ''}
                  onChange={(e) => setEditingEntry(prev => ({ ...prev, title: e.target.value }))}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="kb-category">Category *</label>
                  <select
                    id="kb-category"
                    className="form-control form-select"
                    value={editingEntry.category || 'General'}
                    onChange={(e) => setEditingEntry(prev => ({ ...prev, category: e.target.value }))}
                    required
                  >
                    {KB_CATEGORIES.filter(c => c !== 'All').map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label" htmlFor="kb-tags">Tags (comma-separated)</label>
                  <input
                    id="kb-tags"
                    type="text"
                    className="form-control"
                    placeholder="e.g. cloud, security, database"
                    value={editingEntry.tags?.join(', ') || ''}
                    onChange={(e) => {
                      const tags = e.target.value.split(',').map(t => t.trim()).filter(Boolean);
                      setEditingEntry(prev => ({ ...prev, tags }));
                    }}
                  />
                </div>
              </div>

              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label" htmlFor="kb-content">Detailed Content *</label>
                <textarea
                  id="kb-content"
                  className="form-control"
                  placeholder="Enter content details, company summaries, technical details, pricing constraints, or SLA requirements."
                  value={editingEntry.content || ''}
                  onChange={(e) => setEditingEntry(prev => ({ ...prev, content: e.target.value }))}
                  rows={8}
                  style={{ minHeight: 180, resize: 'vertical' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2, justifyContent: 'center' }} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}

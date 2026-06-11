'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Template } from '../../lib/types';

const CATEGORY_ICONS: Record<string, string> = {
  'Enterprise Software': '🏢',
  'Business Software': '💼',
  'Mobile Development': '📱',
  'Web Development': '🌐',
  'Operations Software': '📦',
  'AI & ML': '🧠',
  'Academic': '🎓',
  'Quotation': '📄',
  'General': '📋',
};

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const fetchTemplates = () => {
    fetch('/api/templates')
      .then((r) => r.json())
      .then((d) => { setTemplates(d.templates || []); setLoading(false); });
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setUploadError('');
    setUploadSuccess(false);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/templates/import', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to import template');
      }

      setUploadSuccess(true);
      fetchTemplates();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const filtered = selectedCategory === 'All'
    ? templates
    : templates.filter((t) => t.category === selectedCategory);

  // Dynamically resolve category options
  const categoriesList = ['All', ...Array.from(new Set(templates.map((t) => t.category)))];

  return (
    <div className="page-wrapper">
      <div className="container" style={{ padding: '40px 24px 80px' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 40, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 className="display-md" style={{ marginBottom: 8 }}>Proposal Templates</h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              {templates.length} enterprise-grade templates. AI auto-selects the best one for your project.
            </p>
          </div>
          <Link href="/generator" className="btn btn-primary" id="templates-cta-btn">
            ✦ Start Generating
          </Link>
        </div>

        {/* Template Import Section */}
        <div className="card" style={{ marginBottom: 32, padding: 24, border: '1px dashed var(--border-strong)', background: 'var(--accent-glow)' }}>
          <h2 style={{ fontSize: '1rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-display)' }}>
            📥 Import Your Company Template
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
            Upload an existing company proposal document (Word .docx, PDF, or .txt). The AI will analyze your formatting style, section structures, and color themes, creating a custom template and matching Style Profile.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <label style={{
              flex: 1, height: 100, border: '2px dashed var(--border)', borderRadius: 'var(--radius-lg)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', background: 'var(--bg-elevated)', transition: 'border-color var(--transition-fast)'
            }}
            onDragOver={(e) => { e.preventDefault(); }}
            onDrop={async (e) => {
              e.preventDefault();
              if (e.dataTransfer.files?.[0]) {
                handleFileUpload(e.dataTransfer.files[0]);
              }
            }}
            >
              <input
                type="file"
                accept=".docx,.pdf,.txt"
                style={{ display: 'none' }}
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
                disabled={uploading}
              />
              {uploading ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="animate-spin" style={{ display: 'inline-block', width: 16, height: 16, border: '2px solid var(--accent)', borderTopColor: 'transparent', borderRadius: '50%' }} />
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>AI is learning document styles and structure...</span>
                </div>
              ) : (
                <>
                  <span style={{ fontSize: '1.5rem', marginBottom: 4 }}>📄</span>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Drag & drop or click to browse (PDF, DOCX, TXT)</span>
                </>
              )}
            </label>
          </div>

          {uploadError && (
            <div style={{ marginTop: 12, padding: 10, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 'var(--radius-md)', color: 'var(--error)', fontSize: '0.8rem' }}>
              ⚠️ {uploadError}
            </div>
          )}

          {uploadSuccess && (
            <div style={{ marginTop: 12, padding: 10, background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 'var(--radius-md)', color: 'var(--success)', fontSize: '0.8rem' }}>
              ✓ Template and style profile learned and added successfully!
            </div>
          )}
        </div>

        {/* Category Filter */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 32 }}>
          {categoriesList.map((cat) => (
            <button
              key={cat}
              id={`filter-${cat.toLowerCase().replace(/\s+/g, '-')}`}
              onClick={() => setSelectedCategory(cat)}
              className={`btn btn-sm ${selectedCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
            >
              {cat !== 'All' && (CATEGORY_ICONS[cat] || '📋')} {cat}
            </button>
          ))}
        </div>

        {/* Templates Grid */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="card" style={{ height: 220 }}>
                <div className="skeleton" style={{ width: 48, height: 48, borderRadius: 12, marginBottom: 16 }} />
                <div className="skeleton" style={{ height: 18, width: '70%', borderRadius: 4, marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 14, borderRadius: 4, marginBottom: 6 }} />
                <div className="skeleton" style={{ height: 14, width: '80%', borderRadius: 4 }} />
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
            {filtered.map((template) => (
              <article
                key={template.id}
                className="card"
                style={{ display: 'flex', flexDirection: 'column' }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
                  <div style={{
                    width: 48, height: 48, borderRadius: 12,
                    background: 'var(--accent-glow)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1.4rem', flexShrink: 0,
                    border: '1px solid var(--border-strong)',
                  }}>
                    {CATEGORY_ICONS[template.category] || '📋'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <h2 style={{ fontSize: '1rem', marginBottom: 4, fontFamily: 'var(--font-display)' }}>
                      {template.name}
                    </h2>
                    <span className="badge badge-muted" style={{ fontSize: '0.7rem' }}>{template.category}</span>
                  </div>
                </div>

                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16, flex: 1 }}>
                  {template.description}
                </p>

                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 6 }}>INCLUDES</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {template.preview_sections.slice(0, 4).map((s) => (
                      <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <span style={{ color: 'var(--success)', fontSize: '0.65rem' }}>✓</span> {s}
                      </div>
                    ))}
                    {template.preview_sections.length > 4 && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>+{template.preview_sections.length - 4} more sections</div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 16 }}>
                  {template.tags.slice(0, 4).map((tag) => (
                    <span key={tag} className="badge badge-muted" style={{ fontSize: '0.65rem' }}>{tag}</span>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    id={`preview-${template.id}`}
                    className="btn btn-ghost btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => setPreviewTemplate(template)}
                  >
                    Preview
                  </button>
                  <Link
                    href={`/generator?template=${template.id}`}
                    id={`use-${template.id}`}
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1, justifyContent: 'center' }}
                  >
                    Use Template
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Preview Modal */}
        {previewTemplate && (
          <div
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              zIndex: 1000, padding: 24, backdropFilter: 'blur(8px)',
            }}
            onClick={() => setPreviewTemplate(null)}
          >
            <div
              style={{
                background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)',
                border: '1px solid var(--border-strong)', maxWidth: 560,
                width: '100%', padding: 32, maxHeight: '80vh', overflow: 'auto',
                boxShadow: 'var(--shadow-lg)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 4 }}>
                    {previewTemplate.name}
                  </h2>
                  <span className="badge badge-primary">{previewTemplate.category}</span>
                </div>
                <button id="close-preview-btn" className="btn btn-ghost btn-sm" onClick={() => setPreviewTemplate(null)}>✕</button>
              </div>

              <p style={{ color: 'var(--text-secondary)', marginBottom: 20, fontSize: '0.9rem' }}>
                {previewTemplate.description}
              </p>

              <div style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: 12, color: 'var(--text-secondary)' }}>
                  PROPOSAL SECTIONS
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {previewTemplate.preview_sections.map((s, i) => (
                    <div key={s} style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 14px', background: 'var(--bg-elevated)',
                      borderRadius: 'var(--radius-md)', fontSize: '0.875rem',
                    }}>
                      <span style={{
                        width: 22, height: 22, background: 'var(--accent-gradient)', color: 'white',
                        borderRadius: '50%', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, flexShrink: 0,
                      }}>{i + 1}</span>
                      {s}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: 10, color: 'var(--text-secondary)' }}>SUITABLE FOR</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {previewTemplate.suitable_for.map((s) => (
                    <span key={s} className="badge badge-muted">{s}</span>
                  ))}
                </div>
              </div>

              <Link href={`/generator?template=${previewTemplate.id}`} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} id="modal-use-btn">
                Use This Template →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

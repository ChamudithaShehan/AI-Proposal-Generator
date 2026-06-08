'use client';

import { useEffect, useState } from 'react';
import type { Proposal } from '../../lib/types';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

const STATUS_COLORS: Record<string, string> = {
  complete: 'badge-success',
  generating: 'badge-warning',
  draft: 'badge-muted',
  error: 'badge-error',
};

const TYPE_LABELS: Record<string, string> = {
  business: '💼 Business',
  technical: '🔧 Technical',
  project: '📋 Project',
};

export default function HistoryPage() {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // load helper removed — initial load performed in useEffect

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const r = await fetch('/api/proposals');
        const d = await r.json();
        if (!mounted) return;
        setProposals(d.proposals || []);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this proposal? This cannot be undone.')) return;
    setDeleting(id);
    await fetch(`/api/proposals?id=${id}`, { method: 'DELETE' });
    setProposals((prev) => prev.filter((p) => p.id !== id));
    setDeleting(null);
  };

  const handleExport = async (id: string, format: 'docx' | 'html') => {
    const res = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proposal_id: id, format }),
    });
    if (!res.ok) return;
    if (format === 'html') {
      const html = await res.text();
      const win = window.open('', '_blank');
      if (win) { win.document.write(html); win.document.close(); win.print(); }
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `proposal_${id.slice(0, 8)}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = proposals.filter((p) =>
    search.trim() === '' ||
    p.analysis.project_title.toLowerCase().includes(search.toLowerCase()) ||
    p.analysis.industry.toLowerCase().includes(search.toLowerCase()) ||
    p.analysis.project_type.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-wrapper">
      <div className="container" style={{ padding: '40px 24px 80px' }}>

        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 40, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 className="display-md" style={{ marginBottom: 8 }}>Proposal History</h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              {proposals.length} proposal{proposals.length !== 1 ? 's' : ''} generated
            </p>
          </div>
          <a href="/generator" className="btn btn-primary" id="history-new-btn">
            ✦ New Proposal
          </a>
        </div>

        {/* Search */}
        <div style={{ marginBottom: 24, maxWidth: 400 }}>
          <input
            id="history-search"
            type="text"
            className="form-control"
            placeholder="Search by project title, industry, type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="card" style={{ height: 100 }}>
                <div style={{ display: 'flex', gap: 12 }}>
                  <div className="skeleton" style={{ width: 48, height: 48, borderRadius: 12 }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="skeleton" style={{ height: 18, width: '40%', borderRadius: 4 }} />
                    <div className="skeleton" style={{ height: 14, width: '60%', borderRadius: 4 }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '80px 24px',
            background: 'var(--bg-surface)', borderRadius: 'var(--radius-xl)',
            border: '1px dashed var(--border)',
          }}>
            <div style={{ fontSize: '3rem', marginBottom: 16 }}>📭</div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 8 }}>
              {search ? 'No matching proposals' : 'No proposals yet'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
              {search ? 'Try a different search term.' : 'Generate your first proposal to see it here.'}
            </p>
            {!search && (
              <a href="/generator" className="btn btn-primary" id="history-empty-cta">
                Generate First Proposal →
              </a>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filtered.map((proposal) => (
              <article
                key={proposal.id}
                className="card"
                style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '20px 24px' }}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: 'var(--accent-glow)', border: '1px solid var(--border-strong)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.3rem', flexShrink: 0,
                }}>
                  {TYPE_LABELS[proposal.proposal_type]?.split(' ')[0] || '📋'}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <h2 style={{ fontSize: '0.95rem', fontFamily: 'var(--font-display)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 300 }}>
                      {proposal.analysis.project_title}
                    </h2>
                    <span className={`badge ${STATUS_COLORS[proposal.status] || 'badge-muted'}`} style={{ fontSize: '0.65rem' }}>
                      {proposal.status}
                    </span>
                    <span className="badge badge-muted" style={{ fontSize: '0.65rem' }}>
                      {TYPE_LABELS[proposal.proposal_type] || proposal.proposal_type}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {proposal.analysis.industry} · {proposal.analysis.project_type} · {proposal.sections.length} sections
                    &nbsp;·&nbsp; {formatDate(proposal.created_at)}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
                  {proposal.status === 'complete' && (
                    <>
                      <button
                        id={`download-docx-${proposal.id.slice(0, 8)}`}
                        className="btn btn-primary btn-sm"
                        onClick={() => handleExport(proposal.id, 'docx')}
                      >
                        📥 DOCX
                      </button>
                      <button
                        id={`download-pdf-${proposal.id.slice(0, 8)}`}
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleExport(proposal.id, 'html')}
                      >
                        🖨️ PDF
                      </button>
                    </>
                  )}
                  <button
                    id={`delete-${proposal.id.slice(0, 8)}`}
                    className="btn btn-danger btn-sm"
                    disabled={deleting === proposal.id}
                    onClick={() => handleDelete(proposal.id)}
                  >
                    {deleting === proposal.id ? '...' : '🗑'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

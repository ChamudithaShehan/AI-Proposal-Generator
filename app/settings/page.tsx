'use client';

import { useEffect, useState } from 'react';
import type { ProposalType } from '../../lib/types';

interface LocalSettings {
  ollama_model: string;
  ollama_host: string;
  default_proposal_type: ProposalType;
  company_name: string;
  theme: 'dark' | 'light' | 'system';
}

const SECTION_CARD = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="card" style={{ marginBottom: 20 }}>
    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', marginBottom: 20, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
      {title}
    </h2>
    {children}
  </div>
);

const SUGGESTED_MODELS = [
  { value: 'llama3', label: 'Llama 3 (8B)', badge: 'Recommended' },
  { value: 'llama3:70b', label: 'Llama 3 (70B)', badge: 'High Quality' },
  { value: 'mistral', label: 'Mistral (7B)', badge: 'Fast' },
  { value: 'gemma3:12b', label: 'Gemma 3 (12B)', badge: 'Balanced' },
  { value: 'phi4-mini', label: 'Phi-4 Mini', badge: 'Lightweight' },
  { value: 'deepseek-r1', label: 'DeepSeek-R1', badge: 'Reasoning' },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<LocalSettings>({
    ollama_model: 'llama3',
    ollama_host: 'http://localhost:11434',
    default_proposal_type: 'project',
    company_name: '',
    theme: 'dark',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [pingStatus, setPingStatus] = useState<'idle' | 'checking' | 'ok' | 'fail'>('idle');

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => {
        setSettings({
          ollama_model: d.ollama_model || 'llama3',
          ollama_host: d.ollama_host || 'http://localhost:11434',
          default_proposal_type: d.default_proposal_type || 'project',
          company_name: d.company_name || '',
          theme: d.theme || 'dark',
        });
        setLoading(false);
      });
  }, []);

  const handlePingOllama = async () => {
    setPingStatus('checking');
    try {
      const host = settings.ollama_host || 'http://localhost:11434';
      const res = await fetch(`/api/settings/ping-ollama?host=${encodeURIComponent(host)}`);
      setPingStatus(res.ok ? 'ok' : 'fail');
    } catch {
      setPingStatus('fail');
    }
    setTimeout(() => setPingStatus('idle'), 4000);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSaved(false);

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ai_provider: 'ollama',
          ...settings,
        }),
      });
      if (!res.ok) throw new Error('Failed to save');
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-wrapper">
        <div className="container" style={{ padding: '40px 24px' }}>
          <div className="skeleton" style={{ height: 36, width: 200, borderRadius: 8, marginBottom: 40 }} />
          <div className="skeleton" style={{ height: 200, borderRadius: 16 }} />
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="container" style={{ padding: '40px 24px 80px', maxWidth: 720 }}>

        <div style={{ marginBottom: 40 }}>
          <h1 className="display-md" style={{ marginBottom: 8 }}>Settings</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Configure your local Ollama AI model and preferences.</p>
        </div>

        {/* Ollama Configuration */}
        <SECTION_CARD title="🦙 Ollama — Local AI">
          {/* Model picker */}
          <div className="form-group" style={{ marginBottom: 20 }}>
            <label className="form-label">Model</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
              {SUGGESTED_MODELS.map((m) => (
                <button
                  key={m.value}
                  id={`model-${m.value.replace(':', '-')}`}
                  onClick={() => setSettings((s) => ({ ...s, ollama_model: m.value }))}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: `2px solid ${settings.ollama_model === m.value ? 'var(--accent)' : 'var(--border)'}`,
                    background: settings.ollama_model === m.value ? 'var(--accent-glow)' : 'var(--bg-elevated)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.8rem', color: settings.ollama_model === m.value ? 'var(--accent)' : 'var(--text-primary)', marginBottom: 2 }}>
                    {m.label}
                  </div>
                  <span className={`badge ${m.badge === 'Recommended' ? 'badge-success' : 'badge-muted'}`} style={{ fontSize: '0.6rem' }}>
                    {m.badge}
                  </span>
                </button>
              ))}
            </div>

            {/* Custom model input */}
            <input
              id="custom-model-input"
              type="text"
              className="form-control"
              placeholder="Or type a custom model name, e.g. llama3:70b"
              value={settings.ollama_model}
              onChange={(e) => setSettings((s) => ({ ...s, ollama_model: e.target.value }))}
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Pull the model first:{' '}
              <code style={{ background: 'var(--bg-elevated)', padding: '2px 6px', borderRadius: 4 }}>
                ollama pull {settings.ollama_model}
              </code>
            </span>
          </div>

          {/* Host + ping */}
          <div className="form-group">
            <label className="form-label" htmlFor="ollama-host">Ollama Server URL</label>
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                id="ollama-host"
                type="text"
                className="form-control"
                placeholder="http://localhost:11434"
                value={settings.ollama_host}
                onChange={(e) => setSettings((s) => ({ ...s, ollama_host: e.target.value }))}
              />
              <button
                id="ping-ollama-btn"
                className="btn btn-secondary"
                onClick={handlePingOllama}
                disabled={pingStatus === 'checking'}
                style={{ flexShrink: 0 }}
              >
                {pingStatus === 'checking' ? '...' : pingStatus === 'ok' ? '✅' : pingStatus === 'fail' ? '❌' : '🔌 Ping'}
              </button>
            </div>
            <span style={{ fontSize: '0.75rem', color: pingStatus === 'ok' ? 'var(--success)' : pingStatus === 'fail' ? 'var(--error)' : 'var(--text-muted)' }}>
              {pingStatus === 'ok' ? 'Ollama is reachable ✓' : pingStatus === 'fail' ? 'Cannot connect — is Ollama running?' : 'Default: http://localhost:11434'}
            </span>
          </div>
        </SECTION_CARD>

        {/* Proposal Defaults */}
        <SECTION_CARD title="📋 Proposal Defaults">
          <div className="form-group">
            <label className="form-label" htmlFor="default-proposal-type">Default Proposal Type</label>
            <select
              id="default-proposal-type"
              className="form-control form-select"
              value={settings.default_proposal_type}
              onChange={(e) => setSettings((s) => ({ ...s, default_proposal_type: e.target.value as ProposalType }))}
            >
              <option value="project">Project Proposal (Full)</option>
              <option value="business">Business Proposal</option>
              <option value="technical">Technical Proposal</option>
            </select>
          </div>
        </SECTION_CARD>

        {/* Company Branding */}
        <SECTION_CARD title="🏢 Company Branding">
          <div className="form-group">
            <label className="form-label" htmlFor="company-name">Company Name</label>
            <input
              id="company-name"
              type="text"
              className="form-control"
              placeholder="Your Company Name"
              value={settings.company_name}
              onChange={(e) => setSettings((s) => ({ ...s, company_name: e.target.value }))}
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Appears in DOCX headers and cover page
            </span>
          </div>
        </SECTION_CARD>

        {/* Theme */}
        <SECTION_CARD title="🎨 Appearance">
          <div className="form-group">
            <label className="form-label">Theme</label>
            <div style={{ display: 'flex', gap: 10 }}>
              {(['dark', 'light', 'system'] as const).map((t) => (
                <button
                  key={t}
                  id={`theme-${t}`}
                  className={`btn ${settings.theme === t ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                  onClick={() => setSettings((s) => ({ ...s, theme: t }))}
                  style={{ textTransform: 'capitalize' }}
                >
                  {t === 'dark' ? '🌙' : t === 'light' ? '☀️' : '⚙️'} {t}
                </button>
              ))}
            </div>
          </div>
        </SECTION_CARD>

        {/* Ollama quick-start tip */}
        <div style={{
          padding: '16px 20px',
          background: 'rgba(74, 144, 217, 0.08)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-md)',
          marginBottom: 24,
          fontSize: '0.875rem',
          color: 'var(--text-secondary)',
          lineHeight: 1.7,
        }}>
          <strong style={{ color: 'var(--accent)' }}>🦙 Quick Setup:</strong>
          <ol style={{ marginTop: 8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <li>Install Ollama from <a href="https://ollama.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>ollama.com</a></li>
            <li>Pull the model: <code style={{ background: 'var(--bg-elevated)', padding: '1px 6px', borderRadius: 4 }}>ollama pull llama3</code></li>
            <li>Ensure Ollama is running (it starts automatically on most systems)</li>
            <li>Click <strong style={{ color: 'var(--text-primary)' }}>🔌 Ping</strong> above to verify the connection</li>
          </ol>
        </div>

        {error && (
          <div style={{ padding: 12, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 'var(--radius-md)', color: 'var(--error)', fontSize: '0.875rem', marginBottom: 16 }}>
            ⚠️ {error}
          </div>
        )}
        {saved && (
          <div style={{ padding: 12, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 'var(--radius-md)', color: 'var(--success)', fontSize: '0.875rem', marginBottom: 16 }}>
            ✅ Settings saved successfully!
          </div>
        )}

        <button
          id="save-settings-btn"
          className={`btn btn-primary btn-lg ${saving ? 'btn-disabled' : ''}`}
          onClick={handleSave}
          disabled={saving}
          style={{ width: '100%', justifyContent: 'center' }}
        >
          {saving ? 'Saving...' : '💾 Save Settings'}
        </button>
      </div>
    </div>
  );
}

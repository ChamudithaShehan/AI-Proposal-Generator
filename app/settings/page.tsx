'use client';

import { useEffect, useState } from 'react';
import type { ProposalType } from '../../lib/types';

interface LocalSettings {
  // AI
  ollama_model: string;
  ollama_host: string;
  default_proposal_type: ProposalType;
  theme: 'dark' | 'light' | 'system';

  // Company Profile
  company_name: string;
  company_registration: string;
  company_tagline: string;
  company_who_we_are: string;

  // Contact Details
  company_phone_pm: string;
  company_phone_analyst: string;
  company_email: string;
  company_website: string;

  // Banking / Payment
  bank_account_name: string;
  bank_name: string;
  bank_branch: string;
  bank_account_number: string;
  bank_contact_phone: string;
}

const DEFAULTS: LocalSettings = {
  ollama_model: 'llama3',
  ollama_host: 'http://localhost:11434',
  default_proposal_type: 'project',
  theme: 'dark',
  company_name: '',
  company_registration: '',
  company_tagline: '',
  company_who_we_are: '',
  company_phone_pm: '',
  company_phone_analyst: '',
  company_email: '',
  company_website: '',
  bank_account_name: '',
  bank_name: '',
  bank_branch: '',
  bank_account_number: '',
  bank_contact_phone: '',
};

const SECTION_CARD = ({ title, icon, children }: { title: string; icon?: string; children: React.ReactNode }) => (
  <div className="card" style={{ marginBottom: 24 }}>
    <h2 style={{
      fontFamily: 'var(--font-display)',
      fontSize: '0.95rem',
      marginBottom: 20,
      paddingBottom: 12,
      borderBottom: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      gap: 8,
    }}>
      {icon && <span>{icon}</span>}
      {title}
    </h2>
    {children}
  </div>
);

const FormField = ({
  id, label, hint, children,
}: {
  id?: string; label: string; hint?: string; children: React.ReactNode;
}) => (
  <div className="form-group" style={{ marginBottom: 18 }}>
    <label className="form-label" htmlFor={id}>{label}</label>
    {children}
    {hint && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{hint}</span>}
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
  const [settings, setSettings] = useState<LocalSettings>(DEFAULTS);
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
          theme: d.theme || 'dark',
          company_name: d.company_name || '',
          company_registration: d.company_registration || '',
          company_tagline: d.company_tagline || '',
          company_who_we_are: d.company_who_we_are || '',
          company_phone_pm: d.company_phone_pm || '',
          company_phone_analyst: d.company_phone_analyst || '',
          company_email: d.company_email || '',
          company_website: d.company_website || '',
          bank_account_name: d.bank_account_name || '',
          bank_name: d.bank_name || '',
          bank_branch: d.bank_branch || '',
          bank_account_number: d.bank_account_number || '',
          bank_contact_phone: d.bank_contact_phone || '',
        });
        setLoading(false);
      });
  }, []);

  const set = (key: keyof LocalSettings) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => setSettings((s) => ({ ...s, [key]: e.target.value }));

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
        body: JSON.stringify({ ai_provider: 'ollama', ...settings }),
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
      <div className="container" style={{ padding: '40px 24px 80px', maxWidth: 780 }}>

        <div style={{ marginBottom: 40 }}>
          <h1 className="display-md" style={{ marginBottom: 8 }}>Settings</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Configure your AI model, company profile, contact details, and payment information used across all proposals.
          </p>
        </div>

        {/* ─── AI Model ───────────────────────────────────────────────────── */}
        <SECTION_CARD icon="🦙" title="Local AI — Ollama">
          <FormField label="Model">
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
            <input
              id="custom-model-input"
              type="text"
              className="form-control"
              placeholder="Or type a custom model name, e.g. llama3:70b"
              value={settings.ollama_model}
              onChange={set('ollama_model')}
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Pull the model first:{' '}
              <code style={{ background: 'var(--bg-elevated)', padding: '2px 6px', borderRadius: 4 }}>
                ollama pull {settings.ollama_model}
              </code>
            </span>
          </FormField>

          <FormField id="ollama-host" label="Ollama Server URL">
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                id="ollama-host"
                type="text"
                className="form-control"
                placeholder="http://localhost:11434"
                value={settings.ollama_host}
                onChange={set('ollama_host')}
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
          </FormField>
        </SECTION_CARD>

        {/* ─── Proposal Defaults ────────────────────────────────────────── */}
        <SECTION_CARD icon="📋" title="Proposal Defaults">
          <FormField id="default-proposal-type" label="Default Proposal Type">
            <select
              id="default-proposal-type"
              className="form-control form-select"
              value={settings.default_proposal_type}
              onChange={set('default_proposal_type')}
            >
              <option value="project">Project Proposal (Full)</option>
              <option value="business">Business Proposal</option>
              <option value="technical">Technical Proposal</option>
            </select>
          </FormField>
        </SECTION_CARD>

        {/* ─── Company Profile ──────────────────────────────────────────── */}
        <SECTION_CARD icon="🏢" title="Company Profile">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <FormField id="company-name" label="Company Name" hint="Appears in DOCX headers and cover page">
              <input
                id="company-name"
                type="text"
                className="form-control"
                placeholder="e.g. Braintisa"
                value={settings.company_name}
                onChange={set('company_name')}
              />
            </FormField>
            <FormField id="company-registration" label="Registration Number" hint="e.g. PV 00355124">
              <input
                id="company-registration"
                type="text"
                className="form-control"
                placeholder="e.g. PV 00355124"
                value={settings.company_registration}
                onChange={set('company_registration')}
              />
            </FormField>
          </div>
          <FormField id="company-tagline" label="Company Tagline" hint="Used on the cover page below the company name">
            <input
              id="company-tagline"
              type="text"
              className="form-control"
              placeholder="e.g. Innovation Meets Excellence"
              value={settings.company_tagline}
              onChange={set('company_tagline')}
            />
          </FormField>
          <FormField
            id="company-who-we-are"
            label="Who We Are? — Default Text"
            hint="This text will be used as the 'Who We Are?' section in every proposal. You can still edit it per-proposal."
          >
            <textarea
              id="company-who-we-are"
              className="form-control"
              placeholder="At [Company Name], we do not simply build software; we build smart digital tools..."
              value={settings.company_who_we_are}
              onChange={set('company_who_we_are')}
              rows={6}
              style={{ resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6 }}
            />
          </FormField>
        </SECTION_CARD>

        {/* ─── Contact Details ─────────────────────────────────────────── */}
        <SECTION_CARD icon="📞" title="Contact Details">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <FormField id="company-phone-pm" label="Project Manager Phone" hint="Printed on the closing page">
              <input
                id="company-phone-pm"
                type="text"
                className="form-control"
                placeholder="+94 70 294 0593"
                value={settings.company_phone_pm}
                onChange={set('company_phone_pm')}
              />
            </FormField>
            <FormField id="company-phone-analyst" label="Business Analyst Phone">
              <input
                id="company-phone-analyst"
                type="text"
                className="form-control"
                placeholder="+94 70 511 7762"
                value={settings.company_phone_analyst}
                onChange={set('company_phone_analyst')}
              />
            </FormField>
            <FormField id="company-email" label="Company Email">
              <input
                id="company-email"
                type="email"
                className="form-control"
                placeholder="support@company.com"
                value={settings.company_email}
                onChange={set('company_email')}
              />
            </FormField>
            <FormField id="company-website" label="Website">
              <input
                id="company-website"
                type="text"
                className="form-control"
                placeholder="https://www.company.com"
                value={settings.company_website}
                onChange={set('company_website')}
              />
            </FormField>
          </div>
        </SECTION_CARD>

        {/* ─── Bank / Payment Details ──────────────────────────────────── */}
        <SECTION_CARD icon="🏦" title="Bank & Payment Details">
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: 18 }}>
            These details are included in the <strong>Proposed Payment Milestones</strong> section of every proposal.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <FormField id="bank-account-name" label="Account Holder Name">
              <input
                id="bank-account-name"
                type="text"
                className="form-control"
                placeholder="Full legal name"
                value={settings.bank_account_name}
                onChange={set('bank_account_name')}
              />
            </FormField>
            <FormField id="bank-name" label="Bank Name">
              <input
                id="bank-name"
                type="text"
                className="form-control"
                placeholder="e.g. Bank of Ceylon"
                value={settings.bank_name}
                onChange={set('bank_name')}
              />
            </FormField>
            <FormField id="bank-branch" label="Branch">
              <input
                id="bank-branch"
                type="text"
                className="form-control"
                placeholder="e.g. Dambagalla"
                value={settings.bank_branch}
                onChange={set('bank_branch')}
              />
            </FormField>
            <FormField id="bank-account-number" label="Account Number">
              <input
                id="bank-account-number"
                type="text"
                className="form-control"
                placeholder="e.g. 84662228"
                value={settings.bank_account_number}
                onChange={set('bank_account_number')}
              />
            </FormField>
            <FormField id="bank-contact-phone" label="Financial Contact Phone" hint="For payment inquiries / receipt confirmation">
              <input
                id="bank-contact-phone"
                type="text"
                className="form-control"
                placeholder="+94 70 767 6576"
                value={settings.bank_contact_phone}
                onChange={set('bank_contact_phone')}
              />
            </FormField>
          </div>
        </SECTION_CARD>

        {/* ─── Appearance ──────────────────────────────────────────────── */}
        <SECTION_CARD icon="🎨" title="Appearance">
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

        {/* ─── Quick-start tip ─────────────────────────────────────────── */}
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

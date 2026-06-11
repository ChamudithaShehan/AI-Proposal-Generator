import type { ProposalType } from '../../../lib/types';

interface AdditionalNotes {
  budgetConstraints: string;
  specialIntegration: string;
  clientRequirements: string;
  otherNotes: string;
}

interface DescribeStepProps {
  description: string;
  setDescription: (val: string) => void;
  additionalNotesFields: AdditionalNotes;
  setAdditionalNotesFields: React.Dispatch<React.SetStateAction<AdditionalNotes>>;
  proposalType: ProposalType;
  setProposalType: (val: ProposalType) => void;
  analyzing: boolean;
  analyzeError: string;
  handleAnalyze: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

const EXAMPLES = [
  'I need a restaurant POS system with inventory management, cashier management, daily reporting, and supplier tracking. Used by 15 staff across 3 branches.',
  'Build a mobile app for food delivery with real-time tracking, payment integration, and restaurant dashboard.',
  'Create an ERP system for a manufacturing company covering HR, payroll, inventory, production planning, and financial reporting.',
];

const PROPOSAL_TYPES: { value: ProposalType; label: string; desc: string }[] = [
  { value: 'business', label: 'Business Proposal', desc: 'Executive-focused, ROI & investment emphasis' },
  { value: 'technical', label: 'Technical Proposal', desc: 'Architecture, stack, system design detail' },
  { value: 'project', label: 'Project Proposal', desc: 'Complete: business + technical + timeline + budget' },
];

export function DescribeStep({
  description,
  setDescription,
  additionalNotesFields,
  setAdditionalNotesFields,
  proposalType,
  setProposalType,
  analyzing,
  analyzeError,
  handleAnalyze,
  textareaRef,
}: DescribeStepProps) {
  return (
    <div style={{ maxWidth: 780, animation: 'fadeInUp 0.4s ease forwards' }}>
      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: '1.1rem', marginBottom: 4, fontFamily: 'var(--font-display)' }}>
          Describe Your Project
        </h2>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: 24 }}>
          Be as detailed or as brief as you like. AI will ask follow-up questions for anything missing.
        </p>

        <div className="form-group" style={{ marginBottom: 20 }}>
          <label className="form-label" htmlFor="project-description">
            Project Description *
          </label>
          <textarea
            id="project-description"
            ref={textareaRef}
            className="form-control"
            placeholder="e.g. I need a restaurant POS system with inventory management, cashier management, daily reporting, and supplier tracking. Used by 15 staff across 3 branches."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={6}
            style={{ minHeight: 160 }}
          />
        </div>

        <div className="form-group" style={{ marginBottom: 24 }}>
          <label className="form-label">Additional Notes (optional)</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
            <textarea
              id="budget-constraints"
              className="form-control"
              placeholder="Budget constraints (e.g., LKR 50,000 total, or flexible)"
              value={additionalNotesFields.budgetConstraints}
              onChange={(e) => setAdditionalNotesFields(prev => ({ ...prev, budgetConstraints: e.target.value }))}
              rows={2}
            />

            <textarea
              id="special-integration"
              className="form-control"
              placeholder="Special integrations required (e.g., QuickBooks, Stripe, existing ERP)"
              value={additionalNotesFields.specialIntegration}
              onChange={(e) => setAdditionalNotesFields(prev => ({ ...prev, specialIntegration: e.target.value }))}
              rows={2}
            />

            <textarea
              id="client-requirements"
              className="form-control"
              placeholder="Client requirements (e.g., roles, access levels, reporting needs)"
              value={additionalNotesFields.clientRequirements}
              onChange={(e) => setAdditionalNotesFields(prev => ({ ...prev, clientRequirements: e.target.value }))}
              rows={2}
            />

            <textarea
              id="other-notes"
              className="form-control"
              placeholder="Other notes (deadlines, stakeholder names, constraints)"
              value={additionalNotesFields.otherNotes}
              onChange={(e) => setAdditionalNotesFields(prev => ({ ...prev, otherNotes: e.target.value }))}
              rows={2}
            />
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 8 }}>
            Examples: Budget constraints, special integration, client requirements.
          </div>
        </div>

        {/* Proposal Type Selector */}
        <div className="form-group" style={{ marginBottom: 28 }}>
          <label className="form-label">Proposal Type</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {PROPOSAL_TYPES.map((pt) => (
              <button
                key={pt.value}
                id={`proposal-type-${pt.value}`}
                onClick={() => setProposalType(pt.value)}
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  border: `2px solid ${proposalType === pt.value ? 'var(--accent)' : 'var(--border)'}`,
                  background: proposalType === pt.value ? 'var(--accent-glow)' : 'var(--bg-elevated)',
                  color: proposalType === pt.value ? 'var(--accent)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 4 }}>{pt.label}</div>
                <div style={{ fontSize: '0.75rem', opacity: 0.75 }}>{pt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {analyzeError && (
          <div style={{ padding: 12, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 'var(--radius-md)', color: 'var(--error)', fontSize: '0.875rem', marginBottom: 16 }}>
            ⚠️ {analyzeError}
          </div>
        )}

        <button
          id="analyze-btn"
          className={`btn btn-primary btn-lg ${(!description.trim() || analyzing) ? 'btn-disabled' : ''}`}
          onClick={handleAnalyze}
          disabled={!description.trim() || analyzing}
          style={{ width: '100%', justifyContent: 'center' }}
        >
          {analyzing ? (
            <>
              <span className="animate-spin" style={{ display: 'inline-block', width: 16, height: 16, border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%' }} />
              Analyzing with AI...
            </>
          ) : (
            <>
              🧠 Analyze with AI
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </>
          )}
        </button>
      </div>

      {/* Example prompts */}
      <div>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12 }}>💡 Try these examples:</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {EXAMPLES.map((example, i) => (
            <button
              key={i}
              id={`example-prompt-${i + 1}`}
              onClick={() => setDescription(example)}
              style={{
                textAlign: 'left',
                padding: '10px 14px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-secondary)',
                fontSize: '0.8rem',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
                lineHeight: 1.4,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--accent)';
                e.currentTarget.style.color = 'var(--text-primary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }}
            >
              {example}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

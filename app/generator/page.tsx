'use client';

import { useState, useRef, useCallback } from 'react';
import type {
  ProjectAnalysis,
  AnalyzeResponse,
  FollowUpQuestion,
  TemplateRecommendation,
  ProposalType,
  ProposalSection,
  StreamEvent,
} from '../../lib/types';

// ─── Step definitions ────────────────────────────────────────────────────────
const STEPS = ['Describe', 'Analyze', 'Template', 'Generate'];

// ─── Proposal Type labels ───────────────────────────────────────────────────
const PROPOSAL_TYPES: { value: ProposalType; label: string; desc: string }[] = [
  { value: 'business', label: 'Business Proposal', desc: 'Executive-focused, ROI & investment emphasis' },
  { value: 'technical', label: 'Technical Proposal', desc: 'Architecture, stack, system design detail' },
  { value: 'project', label: 'Project Proposal', desc: 'Complete: business + technical + timeline + budget' },
];

// ─── Main Generator Component ────────────────────────────────────────────────
export default function GeneratorPage() {
  const [step, setStep] = useState(0);
  const [description, setDescription] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [proposalType, setProposalType] = useState<ProposalType>('project');

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResponse | null>(null);

  const [followupAnswers, setFollowupAnswers] = useState<Record<string, string>>({});
  const [showFollowup, setShowFollowup] = useState(false);

  const [selectedTemplateId, setSelectedTemplateId] = useState('');

  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [generatedSections, setGeneratedSections] = useState<ProposalSection[]>([]);
  const [streamingSectionId, setStreamingSectionId] = useState<string | null>(null);
  const [sectionContents, setSectionContents] = useState<Record<string, string>>({});
  const [proposalId, setProposalId] = useState('');
  const [done, setDone] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Step 1 → 2: Analyze ─────────────────────────────────────────────────
  const handleAnalyze = useCallback(async () => {
    if (!description.trim()) return;
    setAnalyzing(true);
    setAnalyzeError('');

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description, additional_notes: additionalNotes }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Analysis failed');
      }
      const data: AnalyzeResponse = await res.json();
      setAnalysisResult(data);

      if (data.recommended_templates[0]) {
        setSelectedTemplateId(data.recommended_templates[0].template.id);
      }

      setStep(1);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  }, [description, additionalNotes]);

  // ── Step 2 → 3: Template ────────────────────────────────────────────────
  const handleContinueToTemplate = () => {
    if (analysisResult?.needs_followup && !showFollowup) {
      setShowFollowup(true);
      return;
    }
    setShowFollowup(false);
    setStep(2);
  };

  // ── Step 3 → 4: Generate ────────────────────────────────────────────────
  const handleGenerate = useCallback(async () => {
    if (!analysisResult || !selectedTemplateId) return;
    setGenerating(true);
    setGenerationError('');
    setGeneratedSections([]);
    setSectionContents({});
    setDone(false);
    setStep(3);

    const sectionOrderMap: Array<{ id: string; title: string }> = [];
    const contents: Record<string, string> = {};

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          analysis: analysisResult.analysis,
          template_id: selectedTemplateId,
          proposal_type: proposalType,
          followup_answers: followupAnswers,
        }),
      });

      if (!res.ok || !res.body) throw new Error('Generation request failed');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done: streamDone, value } = await reader.read();
        if (streamDone) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const raw = line.slice(6).trim();
          if (!raw) continue;

          try {
            const event: StreamEvent = JSON.parse(raw);

            if (event.type === 'section_start') {
              if (event.proposal_id) {
                setProposalId(event.proposal_id);
              } else if (event.section_id) {
                setStreamingSectionId(event.section_id);
                sectionOrderMap.push({ id: event.section_id, title: event.section_title || '' });
                contents[event.section_id] = '';
              }
            }

            if (event.type === 'section_chunk' && event.section_id && event.chunk) {
              contents[event.section_id] = (contents[event.section_id] || '') + event.chunk;
              setSectionContents({ ...contents });
            }

            if (event.type === 'section_end') {
              setStreamingSectionId(null);
            }

            if (event.type === 'done') {
              const finalSections: ProposalSection[] = sectionOrderMap.map((s, i) => ({
                id: s.id,
                title: s.title,
                content: contents[s.id] || '',
                order: i,
                type: 'custom',
              }));
              setGeneratedSections(finalSections);
              setDone(true);
            }

            if (event.type === 'error') {
              setGenerationError(event.error || 'Generation error');
            }
          } catch {
            // Skip malformed events
          }
        }
      }
    } catch (err) {
      setGenerationError(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setGenerating(false);
    }
  }, [analysisResult, selectedTemplateId, proposalType, followupAnswers]);

  // ── Export ──────────────────────────────────────────────────────────────
  const handleExport = async (format: 'docx' | 'html') => {
    if (!proposalId) return;
    const res = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proposal_id: proposalId, format }),
    });
    if (!res.ok) return;

    if (format === 'html') {
      const html = await res.text();
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(html);
        win.document.close();
        win.print();
      }
      return;
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `proposal_${proposalId.slice(0, 8)}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-wrapper">
      <div className="container" style={{ padding: '40px 24px 80px' }}>

        {/* ── Page header ── */}
        <div style={{ marginBottom: 40 }}>
          <h1 className="display-md" style={{ marginBottom: 8 }}>
            Proposal Generator
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Describe your project and let AI build a professional proposal for you.
          </p>
        </div>

        {/* ── Step Indicator ── */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 48, maxWidth: 640 }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', flex: i < STEPS.length - 1 ? 1 : 'none' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <div
                  className={`step-circle ${i === step ? 'active' : i < step ? 'completed' : 'pending'}`}
                  aria-label={`Step ${i + 1}: ${s}`}
                >
                  {i < step ? '✓' : i + 1}
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: i === step ? 600 : 400,
                  color: i === step ? 'var(--accent)' : 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                }}>
                  {s}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={`step-connector ${i < step ? 'active' : ''}`}
                  style={{ marginBottom: 20, marginLeft: 8, marginRight: 8 }}
                />
              )}
            </div>
          ))}
        </div>

        {/* ═══ STEP 0: Describe ═══════════════════════════════════════════ */}
        {step === 0 && (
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
                <label className="form-label" htmlFor="additional-notes">
                  Additional Notes (optional)
                </label>
                <textarea
                  id="additional-notes"
                  className="form-control"
                  placeholder="Budget constraints, specific integrations, client requirements, deadline..."
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  rows={3}
                />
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
                {[
                  'I need a hospital patient management system with appointment scheduling, medical records, and billing for a 200-bed hospital.',
                  'Build a mobile app for food delivery with real-time tracking, payment integration, and restaurant dashboard.',
                  'Create an ERP system for a manufacturing company covering HR, payroll, inventory, production planning, and financial reporting.',
                ].map((example, i) => (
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
        )}

        {/* ═══ STEP 1: Analyze Results + Follow-up ════════════════════════ */}
        {step === 1 && analysisResult && (
          <div style={{ maxWidth: 780, animation: 'fadeInUp 0.4s ease forwards' }}>
            {/* Analysis Summary */}
            <div className="card" style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
                  ✅ AI Analysis Complete
                </h2>
                <span className={`badge ${analysisResult.analysis.confidence_score >= 0.8 ? 'badge-success' : analysisResult.analysis.confidence_score >= 0.6 ? 'badge-warning' : 'badge-error'}`}>
                  {Math.round(analysisResult.analysis.confidence_score * 100)}% Confidence
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {[
                  { label: 'Project Title', value: analysisResult.analysis.project_title },
                  { label: 'Project Type', value: analysisResult.analysis.project_type },
                  { label: 'Industry', value: analysisResult.analysis.industry },
                  { label: 'Platform', value: analysisResult.analysis.platform.join(', ') },
                  { label: 'Estimated Users', value: analysisResult.analysis.estimated_users?.toString() },
                  { label: 'Est. Timeline', value: analysisResult.analysis.estimated_timeline },
                  { label: 'Est. Budget', value: analysisResult.analysis.estimated_budget },
                  { label: 'Modules Found', value: analysisResult.analysis.modules.length.toString() },
                ].map((item) => (
                  <div key={item.label} style={{ padding: '12px 16px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{item.label}</div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>{item.value || '—'}</div>
                  </div>
                ))}
              </div>

              {analysisResult.analysis.modules.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8 }}>DETECTED MODULES</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {analysisResult.analysis.modules.map((m) => (
                      <span key={m} className="badge badge-primary">{m}</span>
                    ))}
                  </div>
                </div>
              )}

              {analysisResult.analysis.technologies.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8 }}>SUGGESTED TECHNOLOGIES</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {analysisResult.analysis.technologies.map((t) => (
                      <span key={t} className="badge badge-muted">{t}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Follow-up Questions */}
            {showFollowup && analysisResult.follow_up_questions.length > 0 && (
              <div className="card" style={{ marginBottom: 24, border: '1px solid var(--border-strong)' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', marginBottom: 4 }}>
                  💬 A few more details would help
                </h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
                  These are optional — skip any you&apos;re not sure about.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {analysisResult.follow_up_questions.map((q: FollowUpQuestion) => (
                    <div key={q.id} className="form-group">
                      <label className="form-label" htmlFor={`followup-${q.id}`}>
                        {q.question} {q.required && <span style={{ color: 'var(--error)' }}>*</span>}
                      </label>
                      {q.type === 'select' && q.options ? (
                        <select
                          id={`followup-${q.id}`}
                          className="form-control form-select"
                          value={followupAnswers[q.field] || ''}
                          onChange={(e) => setFollowupAnswers(prev => ({ ...prev, [q.field]: e.target.value }))}
                        >
                          <option value="">Select an option...</option>
                          {q.options.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={`followup-${q.id}`}
                          type={q.type === 'number' ? 'number' : 'text'}
                          className="form-control"
                          placeholder={q.hint || ''}
                          value={followupAnswers[q.field] || ''}
                          onChange={(e) => setFollowupAnswers(prev => ({ ...prev, [q.field]: e.target.value }))}
                        />
                      )}
                      {q.hint && q.type !== 'select' && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{q.hint}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-ghost" onClick={() => setStep(0)}>← Back</button>
              <button id="continue-to-template-btn" className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={handleContinueToTemplate}>
                {analysisResult.needs_followup && !showFollowup ? 'Answer Follow-Up Questions →' : 'Continue to Template Selection →'}
              </button>
            </div>
          </div>
        )}

        {/* ═══ STEP 2: Template Selection ═════════════════════════════════ */}
        {step === 2 && analysisResult && (
          <div style={{ maxWidth: 900, animation: 'fadeInUp 0.4s ease forwards' }}>
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', marginBottom: 8 }}>
                Select Proposal Template
              </h2>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                AI recommends templates ranked by confidence. You can override the selection.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
              {analysisResult.recommended_templates.map((rec: TemplateRecommendation, i: number) => (
                <button
                  key={rec.template.id}
                  id={`template-${rec.template.id}`}
                  onClick={() => setSelectedTemplateId(rec.template.id)}
                  style={{
                    padding: '20px',
                    borderRadius: 'var(--radius-lg)',
                    border: `2px solid ${selectedTemplateId === rec.template.id ? 'var(--accent)' : 'var(--border)'}`,
                    background: selectedTemplateId === rec.template.id ? 'var(--accent-glow)' : 'var(--bg-card)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all var(--transition-fast)',
                    position: 'relative',
                  }}
                >
                  {i === 0 && (
                    <span className="badge badge-success" style={{ position: 'absolute', top: 12, right: 12, fontSize: '0.65rem' }}>
                      ✓ Recommended
                    </span>
                  )}
                  <div style={{ fontSize: '2rem', marginBottom: 12 }}>📋</div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 6, fontFamily: 'var(--font-display)' }}>
                    {rec.template.name}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 12, lineHeight: 1.5 }}>
                    {rec.template.description}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Confidence: <strong style={{ color: 'var(--accent)' }}>{Math.round(rec.confidence * 100)}%</strong>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 10 }}>
                    {rec.template.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="badge badge-muted" style={{ fontSize: '0.65rem' }}>{tag}</span>
                    ))}
                  </div>
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-ghost" onClick={() => setStep(1)}>← Back</button>
              <button
                id="generate-proposal-btn"
                className={`btn btn-primary btn-lg ${!selectedTemplateId ? 'btn-disabled' : ''}`}
                disabled={!selectedTemplateId}
                onClick={handleGenerate}
                style={{ flex: 1, justifyContent: 'center' }}
              >
                ⚡ Generate Proposal Now
              </button>
            </div>
          </div>
        )}

        {/* ═══ STEP 3: Generation & Result ════════════════════════════════ */}
        {step === 3 && (
          <div style={{ maxWidth: 900, animation: 'fadeInUp 0.4s ease forwards' }}>
            {/* Progress header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
              {generating && (
                <div style={{
                  width: 20, height: 20, border: '2px solid var(--accent)', borderTopColor: 'transparent',
                  borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0,
                }} />
              )}
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
                  {done ? '🎉 Proposal Complete!' : '✍️ Generating Your Proposal...'}
                </h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                  {done
                    ? `${generatedSections.length} sections generated — ready to download.`
                    : 'AI is writing each section. This takes 1–2 minutes.'}
                </p>
              </div>
              {done && (
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
                  <button
                    id="export-docx-btn"
                    className="btn btn-primary"
                    onClick={() => handleExport('docx')}
                  >
                    📥 Download DOCX
                  </button>
                  <button
                    id="export-pdf-btn"
                    className="btn btn-secondary"
                    onClick={() => handleExport('html')}
                  >
                    🖨️ Print / PDF
                  </button>
                </div>
              )}
            </div>

            {generationError && (
              <div style={{ padding: 16, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 'var(--radius-md)', color: 'var(--error)', marginBottom: 20 }}>
                ⚠️ {generationError}
              </div>
            )}

            {/* Streaming sections */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {Object.entries(sectionContents).map(([sId, content]) => {
                const sectionMeta = generatedSections.find(s => s.id === sId);
                const title = sectionMeta?.title || 'Generating...';
                const isStreaming = streamingSectionId === sId;

                return (
                  <div
                    key={sId}
                    className="card"
                    style={{
                      animation: 'fadeInUp 0.3s ease forwards',
                      border: isStreaming ? '1px solid var(--accent)' : '1px solid var(--border)',
                      boxShadow: isStreaming ? 'var(--shadow-glow)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                      <div style={{
                        width: 28, height: 28,
                        background: isStreaming ? 'var(--accent-gradient)' : 'var(--bg-elevated)',
                        borderRadius: '50%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.7rem', fontWeight: 700,
                        color: isStreaming ? 'white' : 'var(--text-muted)',
                        flexShrink: 0,
                      }}>
                        {isStreaming ? (
                          <div style={{ width: 10, height: 10, border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                        ) : '✓'}
                      </div>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', color: isStreaming ? 'var(--accent)' : 'var(--text-primary)' }}>
                        {title}
                      </h3>
                      {isStreaming && (
                        <span className="badge badge-primary" style={{ marginLeft: 'auto', fontSize: '0.65rem', animation: 'pulseGlow 1.5s ease-in-out infinite' }}>
                          Writing...
                        </span>
                      )}
                    </div>

                    <div
                      className="proposal-content"
                      style={{ maxHeight: isStreaming ? 'none' : 300, overflow: 'hidden', position: 'relative' }}
                      dangerouslySetInnerHTML={{
                        __html: simpleMarkdownToHtml(content),
                      }}
                    />
                    {!isStreaming && content.length > 800 && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 8 }}>
                        Scroll down in the full preview to read more...
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Loading placeholder for upcoming sections */}
              {generating && (
                <div className="card" style={{ border: '1px dashed var(--border)' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <div className="skeleton" style={{ width: 28, height: 28, borderRadius: '50%' }} />
                    <div className="skeleton" style={{ width: 200, height: 16, borderRadius: 4 }} />
                  </div>
                  <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="skeleton" style={{ height: 12, borderRadius: 4 }} />
                    <div className="skeleton" style={{ height: 12, borderRadius: 4, width: '80%' }} />
                    <div className="skeleton" style={{ height: 12, borderRadius: 4, width: '60%' }} />
                  </div>
                </div>
              )}
            </div>

            {done && (
              <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                <button className="btn btn-ghost" onClick={() => { setStep(0); setDone(false); setGeneratedSections([]); setSectionContents({}); }}>
                  ← Start New Proposal
                </button>
                <button className="btn btn-primary btn-lg" onClick={() => handleExport('docx')} style={{ flex: 1, justifyContent: 'center' }} id="final-download-btn">
                  📥 Download DOCX Proposal
                </button>
                <button className="btn btn-secondary" onClick={() => handleExport('html')} id="final-pdf-btn">
                  🖨️ Print as PDF
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Inline markdown → HTML (minimal, for preview display) ─────────────────
function simpleMarkdownToHtml(md: string): string {
  return md
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`)
    .replace(/^(?!<[hul])(.+)$/gm, '<p>$1</p>');
}

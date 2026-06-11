import type { AnalyzeResponse, TemplateRecommendation } from '../../../lib/types';

interface LockedSections {
  who_we_are?: string | null;
  project_overview?: string | null;
}

interface TemplateStepProps {
  analysisResult: AnalyzeResponse;
  selectedTemplateId: string;
  setSelectedTemplateId: (val: string) => void;
  lockedSectionsEditable: LockedSections | null;
  setLockedSectionsEditable: React.Dispatch<React.SetStateAction<LockedSections | null>>;
  lockedInclude: { who_we_are?: boolean; project_overview?: boolean };
  setLockedInclude: React.Dispatch<React.SetStateAction<{ who_we_are?: boolean; project_overview?: boolean }>>;
  originalLockedSections: LockedSections | null;
  setStep: (step: number) => void;
  handleGenerate: () => void;
}

export function TemplateStep({
  analysisResult,
  selectedTemplateId,
  setSelectedTemplateId,
  lockedSectionsEditable,
  setLockedSectionsEditable,
  lockedInclude,
  setLockedInclude,
  originalLockedSections,
  setStep,
  handleGenerate,
}: TemplateStepProps) {
  const lockedSectionNames = [
    analysisResult.analysis.locked_sections?.who_we_are ? 'Who We Are' : null,
    analysisResult.analysis.locked_sections?.project_overview ? 'Project Overview' : null,
  ].filter((value): value is string => Boolean(value));

  return (
    <div style={{ maxWidth: 900, animation: 'fadeInUp 0.4s ease forwards' }}>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', marginBottom: 8 }}>
          Select Proposal Template
        </h2>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          AI recommends templates ranked by confidence. You can override the selection.
        </p>
        {lockedSectionNames.length > 0 && (
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 8 }}>
            Locked content preserved as-is: {lockedSectionNames.join(', ')}.
          </p>
        )}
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

      {/* Locked Sections Editor */}
      {lockedSectionsEditable && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', marginBottom: 8 }}>Locked Sections Editor</h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
            Edit or remove locked sections that will be preserved verbatim in the final proposal. Uncheck "Include" to unlock a section.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {['who_we_are', 'project_overview'].map((key) => {
              const label = key === 'who_we_are' ? 'Who We Are' : 'Project Overview';
              const value = (lockedSectionsEditable as any)[key] as string | null | undefined;
              return (
                <div key={key} style={{ border: '1px solid var(--border)', padding: 12, borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ fontWeight: 700 }}>{label}</div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        <input
                          type="checkbox"
                          checked={Boolean((lockedInclude as any)[key])}
                          onChange={(e) => setLockedInclude((prev) => ({ ...prev, [key]: e.target.checked }))}
                          style={{ marginRight: 6 }}
                        />
                        Include
                      </label>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          // reset to original
                          setLockedSectionsEditable((prev) => ({ ...(prev || {}), [key]: (originalLockedSections as any)?.[key] ?? null }));
                          setLockedInclude((prev) => ({ ...(prev || {}), [key]: Boolean((originalLockedSections as any)?.[key]) }));
                        }}
                      >
                        Reset
                      </button>
                    </div>
                  </div>

                  <textarea
                    className="form-control"
                    rows={6}
                    placeholder={`Enter ${label} content (this will be preserved exactly if "Include" is checked)`}
                    value={value ?? ''}
                    onChange={(e) => setLockedSectionsEditable((prev) => ({ ...(prev || {}), [key]: e.target.value }))}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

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
  );
}

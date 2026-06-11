import type { AnalyzeResponse, ProjectAnalysis, FollowUpQuestion } from '../../../lib/types';
import { ChipInput } from './ChipInput';
import { AdvancedSettingsAccordion } from './AdvancedSettingsAccordion';

interface AnalyzeStepProps {
  analysisResult: AnalyzeResponse;
  isEditingAnalysis: boolean;
  setIsEditingAnalysis: (val: boolean) => void;
  editedAnalysis: ProjectAnalysis | null;
  setEditedAnalysis: React.Dispatch<React.SetStateAction<ProjectAnalysis | null>>;
  handleSaveAnalysisEdits: () => void;
  analyzing: boolean;
  analyzeError: string;
  showFollowup: boolean;
  setShowFollowup: (val: boolean) => void;
  followupAnswers: Record<string, string>;
  setFollowupAnswers: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  handleContinueToTemplate: () => void;
  setStep: (step: number) => void;
}

export function AnalyzeStep({
  analysisResult,
  isEditingAnalysis,
  setIsEditingAnalysis,
  editedAnalysis,
  setEditedAnalysis,
  handleSaveAnalysisEdits,
  analyzing,
  analyzeError,
  showFollowup,
  setShowFollowup,
  followupAnswers,
  setFollowupAnswers,
  handleContinueToTemplate,
  setStep,
}: AnalyzeStepProps) {
  const lockedSectionNames = [
    analysisResult.analysis.locked_sections?.who_we_are ? 'Who We Are' : null,
    analysisResult.analysis.locked_sections?.project_overview ? 'Project Overview' : null,
  ].filter((value): value is string => Boolean(value));

  return (
    <div style={{ maxWidth: 780, animation: 'fadeInUp 0.4s ease forwards' }}>
      {/* Analysis Summary */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
            ✅ AI Analysis Complete
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {!isEditingAnalysis ? (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setEditedAnalysis(JSON.parse(JSON.stringify(analysisResult.analysis)));
                  setIsEditingAnalysis(true);
                }}
              >
                ✏️ Edit Details
              </button>
            ) : (
              <>
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ color: 'var(--error)', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                  onClick={() => {
                    setIsEditingAnalysis(false);
                    setEditedAnalysis(JSON.parse(JSON.stringify(analysisResult.analysis)));
                  }}
                >
                  ❌ Cancel
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={handleSaveAnalysisEdits}
                >
                  💾 Save Details
                </button>
              </>
            )}
            <span className={`badge ${analysisResult.analysis.confidence_score >= 0.8 ? 'badge-success' : analysisResult.analysis.confidence_score >= 0.6 ? 'badge-warning' : 'badge-error'}`}>
              {Math.round(analysisResult.analysis.confidence_score * 100)}% Confidence
            </span>
          </div>
        </div>

        {!isEditingAnalysis ? (
          <>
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
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-title">Project Title</label>
                <input
                  id="edit-title"
                  type="text"
                  className="form-control"
                  value={editedAnalysis?.project_title || ''}
                  onChange={(e) => setEditedAnalysis(prev => prev ? { ...prev, project_title: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-type">Project Type</label>
                <input
                  id="edit-type"
                  type="text"
                  className="form-control"
                  value={editedAnalysis?.project_type || ''}
                  onChange={(e) => setEditedAnalysis(prev => prev ? { ...prev, project_type: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-industry">Industry</label>
                <input
                  id="edit-industry"
                  type="text"
                  className="form-control"
                  value={editedAnalysis?.industry || ''}
                  onChange={(e) => setEditedAnalysis(prev => prev ? { ...prev, industry: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-users">Estimated Users</label>
                <input
                  id="edit-users"
                  type="number"
                  className="form-control"
                  value={editedAnalysis?.estimated_users ?? 0}
                  onChange={(e) => setEditedAnalysis(prev => prev ? { ...prev, estimated_users: parseInt(e.target.value) || 0 } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-timeline">Est. Timeline</label>
                <input
                  id="edit-timeline"
                  type="text"
                  className="form-control"
                  value={editedAnalysis?.estimated_timeline || ''}
                  onChange={(e) => setEditedAnalysis(prev => prev ? { ...prev, estimated_timeline: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-budget">Est. Budget</label>
                <input
                  id="edit-budget"
                  type="text"
                  className="form-control"
                  value={editedAnalysis?.estimated_budget || ''}
                  onChange={(e) => setEditedAnalysis(prev => prev ? { ...prev, estimated_budget: e.target.value } : null)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Platform(s)</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, padding: '10px 14px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
                {['Web', 'Mobile (iOS)', 'Mobile (Android)', 'Desktop', 'Cloud', 'Hybrid'].map((p) => {
                  const isChecked = editedAnalysis?.platform.includes(p) || false;
                  return (
                    <label key={p} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', cursor: 'pointer', color: 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (!editedAnalysis) return;
                          const updated = e.target.checked
                            ? [...editedAnalysis.platform, p]
                            : editedAnalysis.platform.filter((x) => x !== p);
                          setEditedAnalysis({ ...editedAnalysis, platform: updated });
                        }}
                      />
                      {p}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Detected Modules</label>
              <ChipInput
                chips={editedAnalysis?.modules || []}
                onChange={(chips) => editedAnalysis && setEditedAnalysis({ ...editedAnalysis, modules: chips })}
                placeholder="Add a module..."
              />
            </div>

            <div className="form-group">
              <label className="form-label">Suggested Technologies</label>
              <ChipInput
                chips={editedAnalysis?.technologies || []}
                onChange={(chips) => editedAnalysis && setEditedAnalysis({ ...editedAnalysis, technologies: chips })}
                placeholder="Add a technology..."
              />
            </div>

            <AdvancedSettingsAccordion
              editedAnalysis={editedAnalysis}
              onChange={(updated) => setEditedAnalysis(updated)}
            />
          </div>
        )}

        {lockedSectionNames.length > 0 && (
          <div style={{
            marginTop: 16,
            padding: '12px 14px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-strong)',
            background: 'var(--bg-elevated)',
          }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8 }}>
              LOCKED SECTIONS (AI WILL NOT EDIT)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {lockedSectionNames.map((sectionName) => (
                <span key={sectionName} className="badge badge-warning">{sectionName}</span>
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

      {analyzeError && (
        <div style={{ padding: 12, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 'var(--radius-md)', color: 'var(--error)', fontSize: '0.875rem', marginBottom: 16 }}>
          ⚠️ {analyzeError}
        </div>
      )}

      <div style={{ display: 'flex', gap: 12 }}>
        <button className="btn btn-ghost" onClick={() => setStep(0)}>← Back</button>
        <button id="continue-to-template-btn" className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={handleContinueToTemplate} disabled={analyzing}>
          {analyzing ? (
            <>
              <span className="animate-spin" style={{ display: 'inline-block', width: 16, height: 16, border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', marginRight: 8 }} />
              Saving...
            </>
          ) : (
            analysisResult.needs_followup && !showFollowup ? 'Answer Follow-Up Questions →' : 'Continue to Template Selection →'
          )}
        </button>
      </div>
    </div>
  );
}

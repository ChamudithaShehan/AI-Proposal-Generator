import { useState, useEffect } from 'react';
import type { ProposalSection, ProposalVersion } from '../../../lib/types';
import { simpleMarkdownToHtml } from '../../../lib/utils/markdown';

interface GenerateStepProps {
  generating: boolean;
  done: boolean;
  generatedSections: ProposalSection[];
  sectionContents: Record<string, string>;
  streamingSectionId: string | null;
  proposalId: string;
  generationError: string;
  handleExport: (format: 'docx' | 'html') => void;
  setStep: (step: number) => void;
  setDone: (val: boolean) => void;
  setGeneratedSections: (val: ProposalSection[]) => void;
  setSectionContents: (val: Record<string, string>) => void;
  onSaveSection: (sectionId: string, newContent: string) => Promise<void> | void;
}

export function GenerateStep({
  generating,
  done,
  generatedSections,
  sectionContents,
  streamingSectionId,
  proposalId,
  generationError,
  handleExport,
  setStep,
  setDone,
  setGeneratedSections,
  setSectionContents,
  onSaveSection,
}: GenerateStepProps) {
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editBuffer, setEditBuffer] = useState('');

  const [regeneratingSectionId, setRegeneratingSectionId] = useState<string | null>(null);
  const [regInstructions, setRegInstructions] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);

  // Version History states
  const [proposalVersions, setProposalVersions] = useState<ProposalVersion[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<ProposalVersion | null>(null);
  const [showVersionHistory, setShowVersionHistory] = useState(false);

  const fetchProposalVersions = async () => {
    if (!proposalId) return;
    try {
      const res = await fetch(`/api/proposals?id=${proposalId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.proposal) {
          setProposalVersions(data.proposal.versions || []);
        }
      }
    } catch (err) {
      console.error("Failed to fetch proposal versions", err);
    }
  };

  useEffect(() => {
    if (done && proposalId) {
      fetchProposalVersions();
    }
  }, [done, proposalId]);

  const startEdit = (sId: string, currentContent: string) => {
    setEditingSectionId(sId);
    setEditBuffer(currentContent);
  };

  const cancelEdit = () => {
    setEditingSectionId(null);
    setEditBuffer('');
  };

  const saveEdit = async (sId: string) => {
    await onSaveSection(sId, editBuffer);
    setEditingSectionId(null);
    setEditBuffer('');
    // Refresh history after save
    setTimeout(fetchProposalVersions, 500);
  };

  const restoreVersion = async (version: ProposalVersion) => {
    if (!window.confirm("Are you sure you want to restore this version? This will replace your current active draft content (a backup of your current content will be saved in history).")) {
      return;
    }

    const newSections = version.sections;
    setGeneratedSections(newSections);

    const newContents: Record<string, string> = {};
    newSections.forEach((s) => {
      newContents[s.id] = s.content;
    });
    setSectionContents(newContents);

    try {
      const res = await fetch('/api/proposals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proposal: {
            id: proposalId,
            sections: newSections,
          }
        }),
      });
      if (res.ok) {
        setSelectedVersion(null);
        await fetchProposalVersions();
      } else {
        alert("Failed to restore version on server");
      }
    } catch (err) {
      console.error(err);
      alert("Error restoring version");
    }
  };

  const startRegeneration = async (sId: string) => {
    setIsRegenerating(true);
    setSectionContents({ ...sectionContents, [sId]: '' });

    try {
      const res = await fetch('/api/generate/section', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proposal_id: proposalId,
          section_id: sId,
          instructions: regInstructions,
        }),
      });

      if (!res.ok) throw new Error('Regeneration request failed');
      if (!res.body) throw new Error('No response stream');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulatedContent = '';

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
            const event = JSON.parse(raw);
            if (event.type === 'section_chunk' && event.section_id === sId && event.chunk) {
              accumulatedContent += event.chunk;
              setSectionContents({ ...sectionContents, [sId]: accumulatedContent });
            }
            if (event.type === 'done') {
              setGeneratedSections(
                generatedSections.map((s) =>
                  s.id === sId ? { ...s, content: accumulatedContent } : s
                )
              );
            }
          } catch {
            // Skip partial json errors
          }
        }
      }

      // Refresh history after regeneration
      setTimeout(fetchProposalVersions, 500);
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Regeneration failed');
    } finally {
      setIsRegenerating(false);
      setRegeneratingSectionId(null);
      setRegInstructions('');
    }
  };

  return (
    <div style={{ maxWidth: showVersionHistory ? 1280 : 900, width: '100%', animation: 'fadeInUp 0.4s ease forwards' }}>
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
              ? `${generatedSections.length} sections generated — ready to download. Click Edit below to modify any section.`
              : 'AI is writing each section. This takes 1–2 minutes.'}
          </p>
        </div>
        {done && (
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
            {proposalVersions.length > 0 && (
              <button
                className={`btn ${showVersionHistory ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setShowVersionHistory(!showVersionHistory);
                  if (showVersionHistory) setSelectedVersion(null);
                }}
                style={{ fontSize: '0.85rem' }}
              >
                📜 History ({proposalVersions.length})
              </button>
            )}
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

      {/* Main layout split (if comparing) */}
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {Object.entries(sectionContents).map(([sId, content]) => {
            const sectionMeta = generatedSections.find(s => s.id === sId);
            const title = sectionMeta?.title || 'Generating...';
            const isStreaming = streamingSectionId === sId || (isRegenerating && regeneratingSectionId === sId);
            const isEditing = editingSectionId === sId;

            // Resolve comparison version info for this section
            const backupSection = selectedVersion?.sections.find(
              (s) => s.id === sId || s.title.toLowerCase() === title.toLowerCase()
            );
            const backupContent = backupSection?.content || '';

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
                      {isRegenerating && regeneratingSectionId === sId ? 'Regenerating...' : 'Writing...'}
                    </span>
                  )}

                  {done && !isStreaming && !isEditing && regeneratingSectionId !== sId && !selectedVersion && (
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                      <button
                        className="btn btn-ghost btn-sm"
                        style={{ fontSize: '0.75rem' }}
                        onClick={() => startEdit(sId, content)}
                      >
                        ✏️ Edit Section
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        style={{ fontSize: '0.75rem', color: 'var(--accent)' }}
                        onClick={() => setRegeneratingSectionId(sId)}
                      >
                        ✨ Regenerate
                      </button>
                    </div>
                  )}
                </div>

                {selectedVersion ? (
                  <div style={{ display: 'flex', gap: 20 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em', marginBottom: 8, borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                        Active Version
                      </div>
                      <div
                        className="proposal-content"
                        dangerouslySetInnerHTML={{
                          __html: simpleMarkdownToHtml(content),
                        }}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 0, paddingLeft: 20, borderLeft: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--accent)', fontWeight: 600, letterSpacing: '0.05em', marginBottom: 8, borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                        History Version Backup
                      </div>
                      {backupContent ? (
                        <div
                          className="proposal-content"
                          dangerouslySetInnerHTML={{
                            __html: simpleMarkdownToHtml(backupContent),
                          }}
                        />
                      ) : (
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic', margin: '12px 0' }}>
                          This section did not exist in this version.
                        </p>
                      )}
                    </div>
                  </div>
                ) : isEditing ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <textarea
                      className="form-control"
                      rows={8}
                      value={editBuffer}
                      onChange={(e) => setEditBuffer(e.target.value)}
                      style={{ fontFamily: 'monospace', fontSize: '0.85rem', width: '100%', minHeight: 180 }}
                    />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button className="btn btn-secondary btn-sm" onClick={cancelEdit}>
                        Cancel
                      </button>
                      <button className="btn btn-primary btn-sm" onClick={() => saveEdit(sId)}>
                        Save Changes
                      </button>
                    </div>
                  </div>
                ) : regeneratingSectionId === sId ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                      Provide instructions for the AI on how to rewrite this section (optional):
                    </p>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g., Make the budget breakdown more detailed, rewrite in a concise technical tone..."
                      value={regInstructions}
                      onChange={(e) => setRegInstructions(e.target.value)}
                      disabled={isRegenerating}
                      style={{ fontSize: '0.85rem', width: '100%' }}
                    />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => { setRegeneratingSectionId(null); setRegInstructions(''); }}
                        disabled={isRegenerating}
                      >
                        Cancel
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => startRegeneration(sId)}
                        disabled={isRegenerating}
                      >
                        {isRegenerating ? 'Regenerating...' : '🚀 Submit Rewrite'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div
                      className="proposal-content"
                      style={{ maxHeight: isStreaming ? 'none' : 400, overflow: 'hidden', position: 'relative' }}
                      dangerouslySetInnerHTML={{
                        __html: simpleMarkdownToHtml(content),
                      }}
                    />
                    {!isStreaming && content.length > 800 && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 8 }}>
                        Scroll down in the full preview or download to read more...
                      </div>
                    )}
                  </>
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

        {/* Version History Sidebar */}
        {showVersionHistory && (
          <div style={{
            width: 360,
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: 20,
            position: 'sticky',
            top: 24,
            maxHeight: 'calc(100vh - 120px)',
            overflowY: 'auto',
            animation: 'slideInRight 0.3s ease forwards',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            flexShrink: 0,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
              <h3 style={{ fontSize: '1.1rem', fontFamily: 'var(--font-display)', margin: 0 }}>Version History</h3>
              <button 
                className="btn btn-ghost btn-sm" 
                onClick={() => { setShowVersionHistory(false); setSelectedVersion(null); }}
                style={{ minWidth: 'auto', padding: 4 }}
              >
                ✕
              </button>
            </div>

            {selectedVersion && (
              <div style={{ background: 'var(--accent-glow)', border: '1px solid rgba(74, 144, 217, 0.3)', borderRadius: 'var(--radius-md)', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-primary)', margin: 0, lineHeight: 1.4 }}>
                  <strong>Comparing active draft with:</strong>
                  <br />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {new Date(selectedVersion.timestamp).toLocaleString()} ({selectedVersion.created_by})
                  </span>
                </p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button 
                    className="btn btn-primary btn-sm" 
                    onClick={() => restoreVersion(selectedVersion)}
                    style={{ flex: 1, justifyContent: 'center', fontSize: '0.75rem' }}
                  >
                    Restore This
                  </button>
                  <button 
                    className="btn btn-secondary btn-sm" 
                    onClick={() => setSelectedVersion(null)}
                    style={{ flex: 1, justifyContent: 'center', fontSize: '0.75rem' }}
                  >
                    Clear Compare
                  </button>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {proposalVersions.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0', margin: 0 }}>
                  No backup versions saved yet. Edit or regenerate sections to create versions.
                </p>
              ) : (
                proposalVersions.map((v) => {
                  const isSelected = selectedVersion?.version_id === v.version_id;
                  return (
                    <div
                      key={v.version_id}
                      onClick={() => setSelectedVersion(v)}
                      style={{
                        padding: 12,
                        borderRadius: 'var(--radius-md)',
                        border: isSelected ? '1px solid var(--accent)' : '1px solid var(--border)',
                        background: isSelected ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                        cursor: 'pointer',
                        transition: 'all var(--transition-fast)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {v.created_by}
                        </span>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                          {new Date(v.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                        {new Date(v.timestamp).toLocaleDateString()} • {v.sections?.length || 0} sections
                      </div>
                    </div>
                  );
                })
              )}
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
  );
}

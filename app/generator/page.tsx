'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import type {
  AnalyzeResponse,
  ProposalType,
  ProposalSection,
  StreamEvent,
  ProjectAnalysis,
} from '../../lib/types';
import { StepIndicator } from './_components/StepIndicator';
import { DescribeStep } from './_components/DescribeStep';
import { AnalyzeStep } from './_components/AnalyzeStep';
import { TemplateStep } from './_components/TemplateStep';
import { GenerateStep } from './_components/GenerateStep';

// ─── Step definitions ────────────────────────────────────────────────────────
const STEPS = ['Describe', 'Analyze', 'Template', 'Generate'];

// ─── Main Generator Component ────────────────────────────────────────────────
export default function GeneratorPage() {
  const [step, setStep] = useState(0);
  const [description, setDescription] = useState('');
  const [additionalNotesFields, setAdditionalNotesFields] = useState({
    budgetConstraints: '',
    specialIntegration: '',
    clientRequirements: '',
    otherNotes: '',
  });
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

  // Editable copy of locked sections so user can edit/unlock before generation
  const [lockedSectionsEditable, setLockedSectionsEditable] = useState<{
    who_we_are?: string | null;
    project_overview?: string | null;
  } | null>(null);
  const [lockedInclude, setLockedInclude] = useState<{ who_we_are?: boolean; project_overview?: boolean }>({});
  const [originalLockedSections, setOriginalLockedSections] = useState<{
    who_we_are?: string | null;
    project_overview?: string | null;
  } | null>(null);

  const [isEditingAnalysis, setIsEditingAnalysis] = useState(false);
  const [editedAnalysis, setEditedAnalysis] = useState<ProjectAnalysis | null>(null);

  useEffect(() => {
    if (analysisResult) {
      setEditedAnalysis(JSON.parse(JSON.stringify(analysisResult.analysis)));
      const locked = analysisResult.analysis.locked_sections || {};
      setLockedSectionsEditable({
        who_we_are: locked.who_we_are ?? null,
        project_overview: locked.project_overview ?? null,
      });
      setOriginalLockedSections({
        who_we_are: locked.who_we_are ?? null,
        project_overview: locked.project_overview ?? null,
      });
      setLockedInclude({
        who_we_are: Boolean(locked.who_we_are),
        project_overview: Boolean(locked.project_overview),
      });
    } else {
      setEditedAnalysis(null);
      setLockedSectionsEditable(null);
      setOriginalLockedSections(null);
      setLockedInclude({});
    }
  }, [analysisResult]);

  // ── Step 1 → 2: Analyze ─────────────────────────────────────────────────
  const handleAnalyze = useCallback(async () => {
    if (!description.trim()) return;
    setAnalyzing(true);
    setAnalyzeError('');

    const additionalNotesCombined = [
      additionalNotesFields.budgetConstraints
        ? `Budget Constraints: ${additionalNotesFields.budgetConstraints}`
        : null,
      additionalNotesFields.specialIntegration
        ? `Special Integration: ${additionalNotesFields.specialIntegration}`
        : null,
      additionalNotesFields.clientRequirements
        ? `Client Requirements: ${additionalNotesFields.clientRequirements}`
        : null,
      additionalNotesFields.otherNotes
        ? `Additional Notes: ${additionalNotesFields.otherNotes}`
        : null,
    ].filter(Boolean).join('\n\n');

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description, additional_notes: additionalNotesCombined }),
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
  }, [description, additionalNotesFields]);

  // ── Save Analysis Edits ──────────────────────────────────────────────────
  const handleSaveAnalysisEdits = useCallback(async () => {
    if (!editedAnalysis) return;
    setAnalyzing(true);
    setAnalyzeError('');
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysis: editedAnalysis }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save edits');
      }
      const data: AnalyzeResponse = await res.json();
      setAnalysisResult(data);

      if (data.recommended_templates[0]) {
        setSelectedTemplateId(data.recommended_templates[0].template.id);
      }

      setIsEditingAnalysis(false);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Failed to save edits');
    } finally {
      setAnalyzing(false);
    }
  }, [editedAnalysis]);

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
      // Merge user-edited locked sections into the analysis payload so server/generator respects overrides
      const lockedOverride: Record<string, string | null> = {};
      if (lockedSectionsEditable) {
        if ('who_we_are' in lockedSectionsEditable) {
          lockedOverride.who_we_are = lockedInclude.who_we_are ? (lockedSectionsEditable.who_we_are ?? null) : null;
        }
        if ('project_overview' in lockedSectionsEditable) {
          lockedOverride.project_overview = lockedInclude.project_overview ? (lockedSectionsEditable.project_overview ?? null) : null;
        }
      }

      const payload = {
        analysis: {
          ...analysisResult.analysis,
          locked_sections: Object.keys(lockedOverride).length ? lockedOverride : analysisResult.analysis.locked_sections,
        },
        template_id: selectedTemplateId,
        proposal_type: proposalType,
        followup_answers: followupAnswers,
      } as any;

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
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
  }, [analysisResult, selectedTemplateId, proposalType, followupAnswers, lockedSectionsEditable, lockedInclude]);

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

  const handleSaveSection = useCallback(async (sectionId: string, newContent: string) => {
    const updatedContents = { ...sectionContents, [sectionId]: newContent };
    setSectionContents(updatedContents);

    const updatedSections = generatedSections.map(s =>
      s.id === sectionId ? { ...s, content: newContent } : s
    );
    setGeneratedSections(updatedSections);

    if (proposalId) {
      try {
        await fetch('/api/proposals', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            proposal: {
              id: proposalId,
              sections: updatedSections,
            }
          }),
        });
      } catch (err) {
        console.error("Failed to update proposal on backend", err);
      }
    }
  }, [sectionContents, generatedSections, proposalId]);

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
        <StepIndicator step={step} steps={STEPS} />

        {/* ═══ STEP 0: Describe ═══════════════════════════════════════════ */}
        {step === 0 && (
          <DescribeStep
            description={description}
            setDescription={setDescription}
            additionalNotesFields={additionalNotesFields}
            setAdditionalNotesFields={setAdditionalNotesFields}
            proposalType={proposalType}
            setProposalType={setProposalType}
            analyzing={analyzing}
            analyzeError={analyzeError}
            handleAnalyze={handleAnalyze}
            textareaRef={textareaRef}
          />
        )}

        {/* ═══ STEP 1: Analyze Results + Follow-up ════════════════════════ */}
        {step === 1 && analysisResult && (
          <AnalyzeStep
            analysisResult={analysisResult}
            isEditingAnalysis={isEditingAnalysis}
            setIsEditingAnalysis={setIsEditingAnalysis}
            editedAnalysis={editedAnalysis}
            setEditedAnalysis={setEditedAnalysis}
            handleSaveAnalysisEdits={handleSaveAnalysisEdits}
            analyzing={analyzing}
            analyzeError={analyzeError}
            showFollowup={showFollowup}
            setShowFollowup={setShowFollowup}
            followupAnswers={followupAnswers}
            setFollowupAnswers={setFollowupAnswers}
            handleContinueToTemplate={handleContinueToTemplate}
            setStep={setStep}
          />
        )}

        {/* ═══ STEP 2: Template Selection ═════════════════════════════════ */}
        {step === 2 && analysisResult && (
          <TemplateStep
            analysisResult={analysisResult}
            selectedTemplateId={selectedTemplateId}
            setSelectedTemplateId={setSelectedTemplateId}
            lockedSectionsEditable={lockedSectionsEditable}
            setLockedSectionsEditable={setLockedSectionsEditable}
            lockedInclude={lockedInclude}
            setLockedInclude={setLockedInclude}
            originalLockedSections={originalLockedSections}
            setStep={setStep}
            handleGenerate={handleGenerate}
          />
        )}

        {/* ═══ STEP 3: Generation & Result ════════════════════════════════ */}
        {step === 3 && (
          <GenerateStep
            generating={generating}
            done={done}
            generatedSections={generatedSections}
            sectionContents={sectionContents}
            streamingSectionId={streamingSectionId}
            proposalId={proposalId}
            generationError={generationError}
            handleExport={handleExport}
            setStep={setStep}
            setDone={setDone}
            setGeneratedSections={setGeneratedSections}
            setSectionContents={setSectionContents}
            onSaveSection={handleSaveSection}
          />
        )}
      </div>
    </div>
  );
}

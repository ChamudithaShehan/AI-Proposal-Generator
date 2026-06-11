import { useState } from 'react';
import type { ProjectAnalysis } from '../../../lib/types';
import { ListManager } from './ListManager';

interface AdvancedSettingsAccordionProps {
  editedAnalysis: ProjectAnalysis | null;
  onChange: (updated: ProjectAnalysis) => void;
}

export function AdvancedSettingsAccordion({ editedAnalysis, onChange }: AdvancedSettingsAccordionProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!editedAnalysis) return null;

  const updateList = (field: keyof ProjectAnalysis, newList: string[]) => {
    onChange({ ...editedAnalysis, [field]: newList });
  };

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', marginTop: 12 }}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '100%',
          padding: '14px 18px',
          background: 'var(--bg-elevated)',
          border: 'none',
          color: 'var(--text-primary)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer',
          fontWeight: 600,
          fontSize: '0.9rem',
        }}
      >
        <span>⚙️ Advanced Settings (Client Info, Requirements, Goals)</span>
        <span>{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16, background: 'rgba(10, 22, 40, 0.3)' }}>
          {/* Client & Company Names */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-client-name">Client Name</label>
              <input
                id="edit-client-name"
                type="text"
                className="form-control"
                placeholder="e.g. Acme Corp Inc."
                value={editedAnalysis.client_name || ''}
                onChange={(e) => onChange({ ...editedAnalysis, client_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-company-name">Your Company Name</label>
              <input
                id="edit-company-name"
                type="text"
                className="form-control"
                placeholder="e.g. DevSolutions Ltd."
                value={editedAnalysis.company_name || ''}
                onChange={(e) => onChange({ ...editedAnalysis, company_name: e.target.value })}
              />
            </div>
          </div>

          {/* Business Goals List Manager */}
          <div className="form-group">
            <label className="form-label">Business Goals</label>
            <ListManager
              items={editedAnalysis.business_goals || []}
              onChange={(items) => updateList('business_goals', items)}
              placeholder="Add a business goal..."
            />
          </div>

          {/* Functional Requirements List Manager */}
          <div className="form-group">
            <label className="form-label">Functional Requirements</label>
            <ListManager
              items={editedAnalysis.functional_requirements || []}
              onChange={(items) => updateList('functional_requirements', items)}
              placeholder="Add a functional requirement..."
            />
          </div>

          {/* Non-Functional Requirements List Manager */}
          <div className="form-group">
            <label className="form-label">Non-Functional Requirements</label>
            <ListManager
              items={editedAnalysis.non_functional_requirements || []}
              onChange={(items) => updateList('non_functional_requirements', items)}
              placeholder="Add a non-functional requirement..."
            />
          </div>

          {/* Deliverables List Manager */}
          <div className="form-group">
            <label className="form-label">Project Deliverables</label>
            <ListManager
              items={editedAnalysis.deliverables || []}
              onChange={(items) => updateList('deliverables', items)}
              placeholder="Add a deliverable..."
            />
          </div>
        </div>
      )}
    </div>
  );
}

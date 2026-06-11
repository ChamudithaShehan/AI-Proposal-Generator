import { useState } from 'react';

interface ChipInputProps {
  chips: string[];
  onChange: (chips: string[]) => void;
  placeholder: string;
}

export function ChipInput({ chips, onChange, placeholder }: ChipInputProps) {
  const [inputValue, setInputValue] = useState('');

  const handleAdd = () => {
    if (inputValue.trim() && !chips.includes(inputValue.trim())) {
      onChange([...chips, inputValue.trim()]);
      setInputValue('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6,
        minHeight: 38,
        padding: 6,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)'
      }}>
        {chips.map((chip, index) => (
          <span key={index} className="badge badge-primary" style={{ paddingRight: 6 }}>
            {chip}
            <button
              type="button"
              onClick={() => onChange(chips.filter((_, i) => i !== index))}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                marginLeft: 4,
                fontWeight: 'bold',
                padding: '0 2px',
                fontSize: '0.75rem',
              }}
            >
              ×
            </button>
          </span>
        ))}
        {chips.length === 0 && (
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', padding: '4px 8px' }}>
            No items added yet.
          </span>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          className="form-control"
          placeholder={placeholder}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          style={{ flex: 1 }}
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleAdd}
          style={{ padding: '0 16px' }}
        >
          Add
        </button>
      </div>
    </div>
  );
}

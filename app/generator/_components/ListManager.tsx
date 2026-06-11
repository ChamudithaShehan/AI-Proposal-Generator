import { useState } from 'react';

interface ListManagerProps {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
}

export function ListManager({ items, onChange, placeholder }: ListManagerProps) {
  const [newItemText, setNewItemText] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');

  const handleAdd = () => {
    if (newItemText.trim()) {
      onChange([...items, newItemText.trim()]);
      setNewItemText('');
    }
  };

  const handleSaveEdit = (index: number) => {
    if (editingText.trim()) {
      const updated = [...items];
      updated[index] = editingText.trim();
      onChange(updated);
      setEditingIndex(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {items.length > 0 ? (
        <ul style={{ listStyleType: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {items.map((item, index) => (
            <li
              key={index}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.85rem',
              }}
            >
              {editingIndex === index ? (
                <div style={{ display: 'flex', gap: 8, flex: 1 }}>
                  <input
                    type="text"
                    className="form-control"
                    style={{ padding: '4px 8px', fontSize: '0.85rem' }}
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(index)}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ padding: '4px 10px' }}
                    onClick={() => handleSaveEdit(index)}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '4px 10px' }}
                    onClick={() => setEditingIndex(null)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <span style={{ color: 'var(--text-primary)', flex: 1, paddingRight: 12 }}>{item}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                      onClick={() => {
                        setEditingIndex(index);
                        setEditingText(item);
                      }}
                    >
                      ✏️ Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '4px 8px', fontSize: '0.75rem', color: 'var(--error)' }}
                      onClick={() => onChange(items.filter((_, i) => i !== index))}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '4px 0' }}>
          No items added.
        </div>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          className="form-control"
          placeholder={placeholder}
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAdd())}
          style={{ flex: 1 }}
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleAdd}
          style={{ padding: '0 16px' }}
        >
          Add Item
        </button>
      </div>
    </div>
  );
}

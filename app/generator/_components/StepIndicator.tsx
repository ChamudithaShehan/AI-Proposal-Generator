interface StepIndicatorProps {
  step: number;
  steps: string[];
}

export function StepIndicator({ step, steps }: StepIndicatorProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: 48, maxWidth: 640 }}>
      {steps.map((s, i) => (
        <div key={s} style={{ display: 'flex', alignItems: 'center', flex: i < steps.length - 1 ? 1 : 'none' }}>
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
          {i < steps.length - 1 && (
            <div
              className={`step-connector ${i < step ? 'active' : ''}`}
              style={{ marginBottom: 20, marginLeft: 8, marginRight: 8 }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

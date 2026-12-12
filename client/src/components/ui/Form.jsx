export const Field = ({ label, required, hint, error, children, className = '' }) => (
  <label className={`block ${className}`}>
    {label && <span className="mb-1 block text-sm font-medium text-ink">{label}{required && <span className="text-danger"> *</span>}</span>}
    {children}
    {hint && !error && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}
    {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
  </label>
);

export const Input = (props) => <input {...props} className={`input ${props.className || ''}`} />;
export const Textarea = (props) => <textarea rows={4} {...props} className={`input resize-y ${props.className || ''}`} />;

export const Select = ({ options = [], placeholder, ...props }) => (
  <select {...props} className={`input ${props.className || ''}`}>
    {placeholder !== undefined && <option value="">{placeholder}</option>}
    {options.map((o) => {
      const opt = typeof o === 'string' ? { value: o, label: o } : o;
      return <option key={opt.value} value={opt.value}>{opt.label}</option>;
    })}
  </select>
);

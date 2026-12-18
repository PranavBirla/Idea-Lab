export function Input({
  label,
  error,
  hint,
  className = '',
  id,
  ...props
}) {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-[#1F2421]"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-[#1F2421] placeholder:text-[#8E9691] focus:outline-none focus:ring-2 focus:ring-[#2F6F5E]/25 focus:border-[#2F6F5E] transition-colors ${
          error ? 'border-[#B9382C]' : 'border-[#D8D1C5]'
        } ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-[#6B736E]">{hint}</p>}
      {error && <p className="text-xs text-[#B9382C]">{error}</p>}
    </div>
  );
}

export function Textarea({
  label,
  error,
  hint,
  className = '',
  id,
  rows = 3,
  ...props
}) {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-[#1F2421]"
        >
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        rows={rows}
        className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-[#1F2421] placeholder:text-[#8E9691] focus:outline-none focus:ring-2 focus:ring-[#2F6F5E]/25 focus:border-[#2F6F5E] transition-colors ${
          error ? 'border-[#B9382C]' : 'border-[#D8D1C5]'
        } ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-[#6B736E]">{hint}</p>}
      {error && <p className="text-xs text-[#B9382C]">{error}</p>}
    </div>
  );
}

export function Select({
  label,
  error,
  hint,
  children,
  className = '',
  id,
  ...props
}) {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-[#1F2421]"
        >
          {label}
        </label>
      )}
      <select
        id={inputId}
        className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-[#1F2421] focus:outline-none focus:ring-2 focus:ring-[#2F6F5E]/25 focus:border-[#2F6F5E] transition-colors ${
          error ? 'border-[#B9382C]' : 'border-[#D8D1C5]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {hint && !error && <p className="text-xs text-[#6B736E]">{hint}</p>}
      {error && <p className="text-xs text-[#B9382C]">{error}</p>}
    </div>
  );
}


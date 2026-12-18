export function Card({ children, className = '', padding = 'p-5' }) {
  return (
    <div
      className={`rounded-xl border border-[#E4DFD7] bg-white shadow-[0_1px_2px_rgba(31,36,33,0.04)] ${padding} ${className}`}
    >
      {children}
    </div>
  );
}


import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#2F6F5E] text-white hover:bg-[#25594B] border border-transparent shadow-xs',
  secondary:
    'bg-white text-[#1F2421] border border-[#D8D1C5] hover:bg-[#F3EFE8]',
  warm:
    'bg-[#C45D3E] text-white hover:bg-[#AC4E32] border border-transparent shadow-xs',
  ghost:
    'bg-transparent text-[#525B56] hover:bg-[#F3EFE8] hover:text-[#1F2421] border border-transparent',
  danger:
    'bg-[#B9382C] text-white hover:bg-[#9D2E23] border border-transparent',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-sm',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}


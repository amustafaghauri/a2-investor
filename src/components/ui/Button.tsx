import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-mint text-[#04140B] font-semibold hover:brightness-110 active:brightness-95 glow-mint border border-mint/40',
  secondary:
    'bg-inset text-ink border border-edge hover:border-[#313A4C] hover:bg-[#1D2230]',
  outline:
    'bg-transparent text-ink border border-edge hover:border-mint/40 hover:text-mint',
  ghost: 'bg-transparent text-steel hover:bg-inset hover:text-ink border border-transparent',
  danger: 'bg-transparent text-coral border border-coral/30 hover:bg-coral/10',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-sm gap-2',
};

export function Button({
  children,
  variant = 'secondary',
  size = 'md',
  icon,
  full = false,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  full?: boolean;
}) {
  return (
    <button
      type="button"
      {...rest}
      className={`focus-ring inline-flex items-center justify-center whitespace-nowrap rounded-xl font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${SIZES[size]} ${
        full ? 'w-full' : ''
      } ${className}`}
    >
      {icon}
      {children}
    </button>
  );
}
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'glass' | 'sos';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  className = '',
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  ...props
}) => {
  // Styles for each variant
  const baseStyles = 'inline-flex items-center justify-center font-bold tracking-wide transition-all duration-250 focus:outline-none rounded-2xl active:scale-97 disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100 cursor-pointer select-none';
  
  const sizeStyles = {
    sm: 'py-2.5 px-4 text-sm gap-1.5 rounded-xl',
    md: 'py-4 px-6 text-lg gap-2.5 rounded-2xl',
    lg: 'py-4.5 px-8 text-xl gap-3 rounded-3xl',
  };

  const variantStyles = {
    primary: 'bg-gradient-to-r from-[#7BC8A4] to-[#A8D8EA] hover:from-[#65B792] hover:to-[#91CBE3] text-white shadow-md shadow-[#7BC8A4]/15 border border-[#7BC8A4]/30',
    secondary: 'bg-[#FFD6A5]/20 hover:bg-[#FFD6A5]/35 text-[#2D3748] border border-[#FFD6A5]/25',
    outline: 'border-2 border-[#FFD6A5]/45 bg-white text-[#2D3748] hover:bg-[#FFFDF8] hover:border-[#7BC8A4]/50',
    ghost: 'bg-transparent text-[#2D3748]/75 hover:bg-[#7BC8A4]/15 hover:text-[#7BC8A4]',
    glass: 'bg-white/80 border border-[#FFD6A5]/35 backdrop-blur-md text-[#2D3748] hover:bg-[#FFFDF8] shadow-sm',
    sos: 'bg-gradient-to-r from-[#FF6B6B] to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white font-black tracking-widest shadow-lg shadow-rose-250 border border-white/20 uppercase ring-4 ring-rose-200 animate-pulse',
  };

  const widthStyle = fullWidth ? 'w-full flex' : '';

  return (
    <button
      disabled={disabled || loading}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${widthStyle} ${className}`}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin text-current" />}
      {!loading && leftIcon && <span className="flex items-center justify-center">{leftIcon}</span>}
      <span>{children}</span>
      {!loading && rightIcon && <span className="flex items-center justify-center">{rightIcon}</span>}
    </button>
  );
};

export default Button;

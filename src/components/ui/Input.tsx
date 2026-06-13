import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, error, leftIcon, rightIcon, id, ...props }, ref) => {
    const inputId = id || crypto.randomUUID();

    return (
      <div className="w-full flex flex-col gap-1.5 font-sans">
        {label && (
          <label htmlFor={inputId} className="text-sm font-bold uppercase tracking-wider text-[#2D3748]/75 pl-0.5 font-sans">
            {label}
          </label>
        )}
        
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-4 text-[#7BC8A4] pointer-events-none flex items-center justify-center">
              {leftIcon}
            </span>
          )}
          
          <input
            id={inputId}
            ref={ref}
            className={`w-full bg-white border-2 ${
              error ? 'border-rose-450 focus:border-rose-500' : 'border-[#FFD6A5]/45 focus:border-[#7BC8A4]'
            } rounded-2xl py-4 ${leftIcon ? 'pl-11' : 'pl-4'} ${
              rightIcon ? 'pr-11' : 'pr-4'
            } text-[#2D3748] text-lg placeholder-slate-450 font-semibold transition-all duration-200 outline-none focus:ring-4 focus:ring-[#7BC8A4]/10 disabled:opacity-50 disabled:pointer-events-none`}
            {...props}
          />
          
          {rightIcon && (
            <span className="absolute right-4 text-slate-400 pointer-events-none flex items-center justify-center">
              {rightIcon}
            </span>
          )}
        </div>
        
        {error && (
          <span className="text-xs font-semibold text-rose-500 pl-1 animate-pulse">
            {error}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;

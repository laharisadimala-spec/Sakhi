import { forwardRef } from 'react';
import type { TextareaHTMLAttributes } from 'react';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', label, error, id, rows = 3, ...props }, ref) => {
    const textareaId = id || crypto.randomUUID();

    return (
      <div className="w-full flex flex-col gap-1.5 font-sans">
        {label && (
          <label htmlFor={textareaId} className="text-sm font-bold uppercase tracking-wider text-[#2D3748]/75 pl-0.5 font-sans">
            {label}
          </label>
        )}
        
        <textarea
          id={textareaId}
          ref={ref}
          rows={rows}
          className={`w-full bg-white border-2 ${
            error ? 'border-rose-455 focus:border-rose-500' : 'border-[#FFD6A5]/45 focus:border-[#7BC8A4]'
          } rounded-2xl p-4 text-[#2D3748] text-lg placeholder-slate-400 font-semibold transition-all duration-200 outline-none focus:ring-4 focus:ring-[#7BC8A4]/10 resize-none disabled:opacity-50 disabled:pointer-events-none`}
          {...props}
        />
        
        {error && (
          <span className="text-xs font-semibold text-rose-500 pl-1 animate-pulse">
            {error}
          </span>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
export default Textarea;

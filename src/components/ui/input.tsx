import * as React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-9 w-full rounded-[5px] [[data-runtime=web]_&]:rounded-[8px] border border-[#D3CEC3] [[data-runtime=web]_&]:border-[#A8C3DE] bg-white px-3 py-1 text-xs font-medium text-slate-900 transition-colors file:border-0 file:bg-transparent file:text-xs file:font-semibold placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0F5132] focus-visible:border-[#0F5132] [[data-runtime=web]_&]:focus-visible:ring-[#533AFD] [[data-runtime=web]_&]:focus-visible:border-[#533AFD] disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[5px] [[data-runtime=web]_&]:rounded-full text-xs font-semibold ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5132] [[data-runtime=web]_&]:focus-visible:ring-[#533AFD] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[#0F5132] text-white hover:bg-[#0B3D26] [[data-runtime=web]_&]:bg-[#533AFD] [[data-runtime=web]_&]:hover:bg-[#4434D4] [[data-runtime=web]_&]:shadow-[0_4px_14px_-4px_rgba(83,58,253,0.45)]',
        dark: 'bg-slate-900 text-white hover:bg-slate-800 [[data-runtime=web]_&]:bg-[#0A2540] [[data-runtime=web]_&]:hover:bg-[#16375B]',
        destructive: 'bg-rose-600 text-white hover:bg-rose-700',
        outline: 'border border-[#D3CEC3] bg-white text-slate-800 hover:bg-[#FAF9F6] hover:text-slate-900 [[data-runtime=web]_&]:border-[#E3E8EE] [[data-runtime=web]_&]:hover:bg-[#F6F9FC]',
        secondary: 'bg-[#FAF9F6] text-slate-800 hover:bg-[#EFECE6] border border-[#E6E3DC] [[data-runtime=web]_&]:bg-[#F6F9FC] [[data-runtime=web]_&]:border-[#E3E8EE]',
        ghost: 'hover:bg-[#FAF9F6] hover:text-slate-900 text-slate-600',
        link: 'text-[#0F5132] underline-offset-4 hover:underline p-0 h-auto [[data-runtime=web]_&]:rounded-none',
      },
      size: {
        default: 'h-8.5 px-3.5 py-2 [[data-runtime=web]_&]:px-4',
        sm: 'h-8 rounded-[5px] [[data-runtime=web]_&]:rounded-full px-2.5 [[data-runtime=web]_&]:px-3.5 text-[11px]',
        lg: 'h-10 rounded-[5px] [[data-runtime=web]_&]:rounded-full px-5 text-sm',
        icon: 'h-8 w-8 rounded-[5px] [[data-runtime=web]_&]:rounded-full p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => {
    return (
      <button
        type={type}
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };

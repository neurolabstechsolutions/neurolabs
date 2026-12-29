import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[5px] text-xs font-semibold ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5132] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[#0F5132] text-white hover:bg-[#0B3D26]',
        dark: 'bg-slate-900 text-white hover:bg-slate-800',
        destructive: 'bg-rose-600 text-white hover:bg-rose-700',
        outline: 'border border-[#D3CEC3] bg-white text-slate-800 hover:bg-[#FAF9F6] hover:text-slate-900',
        secondary: 'bg-[#FAF9F6] text-slate-800 hover:bg-[#EFECE6] border border-[#E6E3DC]',
        ghost: 'hover:bg-[#FAF9F6] hover:text-slate-900 text-slate-600',
        link: 'text-[#0F5132] underline-offset-4 hover:underline p-0 h-auto',
      },
      size: {
        default: 'h-8.5 px-3.5 py-2',
        sm: 'h-8 rounded-[5px] px-2.5 text-[11px]',
        lg: 'h-10 rounded-[5px] px-5 text-sm',
        icon: 'h-8 w-8 rounded-[5px] p-0',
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

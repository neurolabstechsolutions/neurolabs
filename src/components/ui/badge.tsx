import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[4px] [[data-runtime=web]_&]:rounded-full px-2 [[data-runtime=web]_&]:px-2.5 py-0.5 text-[10px] font-semibold tracking-tight transition-colors focus:outline-none focus:ring-2 focus:ring-[#0F5132] focus:ring-offset-2 badge-clean',
  {
    variants: {
      variant: {
        default:
          'border border-emerald-200/90 bg-emerald-50 text-[#0F5132] [[data-runtime=web]_&]:border-indigo-200 [[data-runtime=web]_&]:bg-indigo-50 [[data-runtime=web]_&]:text-[#4434D4]',
        secondary:
          'border border-[#E6E3DC] bg-[#FAF9F6] text-slate-700',
        destructive:
          'border border-rose-200 bg-rose-50 text-rose-700',
        outline: 'border border-[#D3CEC3] text-slate-700 bg-white',
        success:
          'border border-emerald-200 bg-emerald-50 text-emerald-800',
        warning:
          'border border-amber-200 bg-amber-50 text-amber-800',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };

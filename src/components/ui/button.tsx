import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 select-none',
  {
    variants: {
      variant: {
        default:
          'bg-blue-600 text-white shadow-sm hover:bg-blue-700',
        pink:
          'bg-rose-600 text-white shadow-sm hover:bg-rose-700',
        amber:
          'bg-amber-500 text-white shadow-sm hover:bg-amber-600',
        emerald:
          'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700',
        purple:
          'bg-violet-600 text-white shadow-sm hover:bg-violet-700',
        pastelBlue:
          'bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100',
        pastelPink:
          'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100',
        pastelYellow:
          'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100',
        pastelGreen:
          'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100',
        outline:
          'border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:border-slate-300',
        danger:
          'bg-red-600 text-white shadow-sm hover:bg-red-700',
        ghost:
          'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
      },
      size: {
        default: 'h-10 px-4 py-2 text-sm',
        sm: 'h-8.5 rounded-lg px-3 py-1.5 text-xs',
        lg: 'h-11 rounded-xl px-6 py-2.5 text-base',
        xl: 'h-12 rounded-2xl px-7 py-3 text-base',
        icon: 'h-9 w-9 rounded-lg',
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
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };

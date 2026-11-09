import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:pointer-events-none disabled:opacity-50 active:translate-y-0.5 select-none',
  {
    variants: {
      variant: {
        default:
          'bg-sky-500 text-white shadow-[0_4px_0_0_#0284c7] hover:bg-sky-600',
        pink:
          'bg-pink-500 text-white shadow-[0_4px_0_0_#db2777] hover:bg-pink-600',
        amber:
          'bg-amber-400 text-slate-900 shadow-[0_4px_0_0_#d97706] hover:bg-amber-500',
        emerald:
          'bg-emerald-500 text-white shadow-[0_4px_0_0_#059669] hover:bg-emerald-600',
        purple:
          'bg-purple-500 text-white shadow-[0_4px_0_0_#7c3aed] hover:bg-purple-600',
        pastelBlue:
          'bg-[#BDE7FF] text-sky-950 border-2 border-sky-300 shadow-[0_4px_0_0_#7dd3fc] hover:bg-sky-200',
        pastelPink:
          'bg-[#FFD6E7] text-pink-950 border-2 border-pink-300 shadow-[0_4px_0_0_#f9a8d4] hover:bg-pink-200',
        pastelYellow:
          'bg-[#FFF1B8] text-amber-950 border-2 border-amber-300 shadow-[0_4px_0_0_#fcd34d] hover:bg-amber-200',
        pastelGreen:
          'bg-[#CFF5D2] text-emerald-950 border-2 border-emerald-300 shadow-[0_4px_0_0_#6ee7b7] hover:bg-emerald-200',
        outline:
          'border-2 border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:border-slate-300',
        danger:
          'bg-rose-500 text-white shadow-[0_4px_0_0_#e11d48] hover:bg-rose-600',
        ghost: 'text-slate-700 hover:bg-slate-100/80',
      },
      size: {
        default: 'h-11 px-5 py-2.5 text-sm',
        sm: 'h-9 rounded-xl px-3.5 text-xs',
        lg: 'h-13 rounded-2xl px-7 py-3.5 text-base',
        xl: 'h-14 rounded-3xl px-8 py-4 text-lg',
        icon: 'h-10 w-10 rounded-xl',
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

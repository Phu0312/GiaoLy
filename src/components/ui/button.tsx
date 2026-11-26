import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-sans text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A46A] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 select-none',
  {
    variants: {
      variant: {
        default:
          'bg-[#5B4636] text-[#FFF9EE] shadow-sm hover:bg-[#463528]',
        gold:
          'bg-[#C7A46A] text-[#2F2116] border border-[#B28C50] shadow-sm hover:bg-[#B89356]',
        pink:
          'bg-[#C26A7A] text-[#FFF9EE] shadow-sm hover:bg-[#AA5666]',
        amber:
          'bg-[#B88435] text-[#FFF9EE] shadow-sm hover:bg-[#9E6F28]',
        emerald:
          'bg-[#3B6E45] text-[#FFF9EE] shadow-sm hover:bg-[#2F5937]',
        purple:
          'bg-[#6D558A] text-[#FFF9EE] shadow-sm hover:bg-[#5B4575]',
        pastelBlue:
          'bg-[#B9DDEB]/55 text-[#234354] border border-[#96C6DA] hover:bg-[#B9DDEB]/85',
        pastelPink:
          'bg-[#EFCBD1]/60 text-[#5C2D36] border border-[#DFAEB7] hover:bg-[#EFCBD1]/90',
        pastelYellow:
          'bg-[#F5DE9B]/65 text-[#543D14] border border-[#E2C36F] hover:bg-[#F5DE9B]/95',
        pastelGreen:
          'bg-[#C7D9B7]/65 text-[#294726] border border-[#A9C295] hover:bg-[#C7D9B7]/95',
        outline:
          'border border-[#DECBB2] bg-[#FFFCF7] text-[#4A382B] shadow-sm hover:bg-[#F5E9D5]/70 hover:border-[#C7A46A]',
        danger:
          'bg-[#A63434] text-[#FFF9EE] shadow-sm hover:bg-[#8C2929]',
        ghost:
          'text-[#5B4636] hover:bg-[#F5E9D5]/80 hover:text-[#3D2C1E]',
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

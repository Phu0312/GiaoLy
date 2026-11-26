import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-sans text-xs font-semibold border transition-colors',
  {
    variants: {
      variant: {
        neutral: 'bg-[#F5E9D5] text-[#5B4636] border-[#E0CCB0]',
        primary: 'bg-[#B9DDEB]/55 text-[#234354] border-[#96C6DA]',
        success: 'bg-[#C7D9B7]/65 text-[#284A24] border-[#A7C192]',
        warning: 'bg-[#F5DE9B]/70 text-[#5C4112] border-[#DFC06B]',
        danger: 'bg-[#EFCBD1]/70 text-[#692632] border-[#DDA8B1]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant,
  ...props
}) => <span className={cn(badgeVariants({ variant }), className)} {...props} />;

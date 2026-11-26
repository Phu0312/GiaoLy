import React from 'react';
import { cn } from '@/utils/cn';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        'rounded-2xl border border-dashed border-[#D8C3A5] bg-[#FFFCF7] px-6 py-11 text-center',
        className
      )}
    >
      {icon && (
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F5E9D5] text-[#7A5E42]">
          {icon}
        </div>
      )}
      <h3 className="font-serif text-lg font-bold text-[#3D2C1E]">{title}</h3>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#7A6352] leading-relaxed">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action}
        </div>
      )}
    </div>
  );
};

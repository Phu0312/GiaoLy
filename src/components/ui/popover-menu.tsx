import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';

interface PopoverMenuProps {
  trigger: React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  align?: 'left' | 'right';
  position?: 'top' | 'bottom';
  menuClassName?: string;
}

export const PopoverMenu: React.FC<PopoverMenuProps> = ({
  trigger,
  children,
  align = 'right',
  position = 'bottom',
  menuClassName,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block">
      <div onClick={() => setOpen((v) => !v)}>{trigger}</div>
      {open && (
        <div
          className={cn(
            'absolute z-50 min-w-[200px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#DFCCB2] bg-[#FFFCF7] p-1.5 shadow-storybook-lg',
            align === 'right' ? 'right-0' : 'left-0',
            position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
            menuClassName
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
};

import React, { forwardRef } from 'react';

import { cn } from '../../lib/utils';

type Variant = 'default' | 'secondary' | 'outline';

const variantClasses: Record<Variant, string> = {
  default: 'bg-[var(--blue,#000091)] text-white hover:bg-[var(--blue,#000091)]/90',
  secondary: 'bg-white text-[var(--blue,#000091)] hover:bg-white/90',
  outline: 'border border-[var(--blue,#000091)] text-[var(--blue,#000091)] bg-white hover:bg-slate-50',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', children, ...props }, ref) => {
    const mergedClassName = cn(
      'inline-flex items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60 disabled:pointer-events-none disabled:opacity-60',
      variantClasses[variant],
      className,
    );

    return (
      <button ref={ref} className={mergedClassName} {...props}>
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';

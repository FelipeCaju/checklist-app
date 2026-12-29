import React from 'react';
import { APP_BRAND } from '@/lib/brand';
import { cn } from '@/lib/utils';

function AppIcon({ className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/20',
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full fill-current">
        <path d={APP_BRAND.iconPath} />
      </svg>
    </span>
  );
}

export default function AppLogo({
  variant = 'full',
  iconClassName,
  textClassName,
  className,
  subtitle,
  subtitleClassName,
}) {
  if (variant === 'icon') {
    return <AppIcon className={iconClassName} />;
  }

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <AppIcon className={iconClassName} />
      <div className={cn('min-w-0', subtitle ? '' : 'flex items-center')}>
        <p className={cn('font-extrabold leading-none tracking-normal text-black', textClassName)}>
          7<span className="text-rose-600">list</span>
        </p>
        {subtitle && (
          <p className={cn('mt-1 text-[10px] uppercase tracking-wider text-slate-400', subtitleClassName)}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

import React from "react";
import AppLogo from '@/components/AppLogo';

export default function AuthLayout({ title, subtitle, footer, children, showHeader = true }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        {showHeader && (
          <div className="text-center mb-10">
            <AppLogo variant="icon" iconClassName="w-16 h-16 rounded-2xl p-3 mx-auto mb-4" />
            <h1 className="text-3xl font-bold tracking-tight text-foreground">{title}</h1>
            {subtitle && <p className="text-muted-foreground mt-2">{subtitle}</p>}
          </div>
        )}
        <div className="bg-card rounded-2xl shadow-sm border border-border p-8">
          {children}
        </div>
        {footer && (
          <p className="text-center text-sm text-muted-foreground mt-6">{footer}</p>
        )}
      </div>
    </div>
  );
}

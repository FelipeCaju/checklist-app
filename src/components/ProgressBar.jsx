import React from 'react';

export default function ProgressBar({ done, total, percent }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-500 mb-1.5">
        <span>{done} de {total} itens concluídos</span>
        <span>{percent}%</span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
        <div className="h-full rounded-full bg-slate-900 transition-all duration-500" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
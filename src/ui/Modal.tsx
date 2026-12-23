import type { ReactNode } from 'react';

export function Modal({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="panel max-h-full w-full max-w-sm overflow-y-auto p-4 text-center">
        <h2 className="mb-2 text-xl font-black">{title}</h2>
        {children}
      </div>
    </div>
  );
}

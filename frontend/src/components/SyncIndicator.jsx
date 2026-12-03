'use client';

// Subtle "last updated" stamp for pages that refresh themselves in the background. The dot pulses while a
// refresh is in flight so the periodic updates are visibly working without any blocker or layout shift.
export default function SyncIndicator({ at, syncing, className = '' }) {
  if (!at && !syncing) return null;
  const time = at ? new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  return (
    <p className={`flex items-center gap-1.5 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 ${className}`} role="status" aria-live="off">
      <span className={`inline-block w-1.5 h-1.5 rounded-full ${syncing ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} aria-hidden="true" />
      {syncing ? 'Syncing…' : `Updated ${time}`}
    </p>
  );
}

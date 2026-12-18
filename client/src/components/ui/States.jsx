import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { Button } from './Button';

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-[#2F6F5E] mb-3" />
      <p className="text-sm text-[#525B56]">{message}</p>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description = '',
  action = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D8D1C5] bg-[#FAF8F5] px-6 py-12 text-center">
      <div className="mb-3 rounded-lg bg-[#F3EFE8] p-3 text-[#525B56]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-[#1F2421]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[#525B56]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load data',
  message = 'Please try again.',
  onRetry = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[#F5C6C2] bg-[#FDECEC]/60 px-6 py-10 text-center">
      <AlertTriangle className="h-6 w-6 text-[#B9382C] mb-2" />
      <h3 className="text-base font-semibold text-[#1F2421]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#6B736E]">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}


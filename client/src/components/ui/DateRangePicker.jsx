import { Calendar } from 'lucide-react';

export function DateRangePicker({
  startValue,
  endValue,
  onStartChange,
  onEndChange,
  minStart,
  startLabel = 'Pickup date & time (IST)',
  endLabel = 'Return date & time (IST)',
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <label className="flex items-center gap-1.5 text-xs font-medium text-[#525B56]">
          <Calendar className="h-3.5 w-3.5 text-[#2F6F5E]" />
          {startLabel}
        </label>
        <input
          type="datetime-local"
          value={startValue}
          min={minStart}
          onChange={(e) => onStartChange(e.target.value)}
          className="w-full rounded-lg border border-[#D8D1C5] bg-white px-3 py-2 text-sm text-[#1F2421] focus:outline-none focus:ring-2 focus:ring-[#2F6F5E]/25 focus:border-[#2F6F5E]"
        />
      </div>
      <div className="space-y-1.5">
        <label className="flex items-center gap-1.5 text-xs font-medium text-[#525B56]">
          <Calendar className="h-3.5 w-3.5 text-[#C45D3E]" />
          {endLabel}
        </label>
        <input
          type="datetime-local"
          value={endValue}
          min={startValue || minStart}
          onChange={(e) => onEndChange(e.target.value)}
          className="w-full rounded-lg border border-[#D8D1C5] bg-white px-3 py-2 text-sm text-[#1F2421] focus:outline-none focus:ring-2 focus:ring-[#2F6F5E]/25 focus:border-[#2F6F5E]"
        />
      </div>
    </div>
  );
}


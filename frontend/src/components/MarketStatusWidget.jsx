import React, { useEffect, useMemo, useState } from 'react';
import { Clock3 } from 'lucide-react';

const getNewYorkParts = (date) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  }).formatToParts(date);

  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
};

const weekdayIndex = (weekday) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekday);

const getMarketStatus = (date) => {
  const parts = getNewYorkParts(date);
  const day = weekdayIndex(parts.weekday);
  const hour = Number(parts.hour);
  const minute = Number(parts.minute);
  const minuteOfDay = hour * 60 + minute;
  const isWeekday = day >= 1 && day <= 5;
  const openMinute = 9 * 60 + 30;
  const closeMinute = 16 * 60;
  const isOpen = isWeekday && minuteOfDay >= openMinute && minuteOfDay < closeMinute;

  let nextOpening = 'Mon 9:30 AM ET';
  if (isWeekday && minuteOfDay < openMinute) {
    nextOpening = 'Today 9:30 AM ET';
  } else if (day >= 1 && day <= 4) {
    nextOpening = 'Tomorrow 9:30 AM ET';
  } else if (day === 0) {
    nextOpening = 'Mon 9:30 AM ET';
  }

  const time = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);

  return {
    isOpen,
    time,
    nextOpening: isOpen ? 'Closes 4:00 PM ET' : nextOpening,
  };
};

const MarketStatusWidget = () => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const status = useMemo(() => getMarketStatus(now), [now]);

  return (
    <section className="market-status rounded-lg border border-slate-800/70 bg-gradient-to-br from-slate-950/70 to-slate-900/50 p-3 shadow-inner shadow-slate-950/40">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${status.isOpen ? 'bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.45)]' : 'bg-red-400 shadow-[0_0_10px_rgba(239,68,68,0.35)]'}`} />
          <span className="text-xs font-bold text-white">Market {status.isOpen ? 'Open' : 'Closed'}</span>
        </div>
        <Clock3 size={13} className="text-slate-500" />
      </div>
      <div className="mt-3 grid gap-1 text-[11px]">
        <div className="flex justify-between gap-2 text-slate-500">
          <span>US Time</span>
          <span className="font-mono font-semibold text-slate-300 tabular-nums">{status.time}</span>
        </div>
        <div className="flex justify-between gap-2 text-slate-500">
          <span>{status.isOpen ? 'Session' : 'Next Open'}</span>
          <span className="text-right font-semibold text-slate-300">{status.nextOpening}</span>
        </div>
      </div>
    </section>
  );
};

export default MarketStatusWidget;

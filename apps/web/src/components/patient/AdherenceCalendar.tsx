import React from 'react';
import { format, subDays, isSameDay } from 'date-fns';

interface AdherenceCalendarProps {
  logs: { logDate: string; status: boolean }[];
}

export default function AdherenceCalendar({ logs }: AdherenceCalendarProps) {
  const today = new Date();

  // Generate past 30 days
  const days = Array.from({ length: 30 }, (_, idx) => {
    const date = subDays(today, 29 - idx);
    const dateStr = format(date, 'yyyy-MM-dd');

    const log = logs.find(l => l.logDate === dateStr);

    let status: 'taken' | 'missed' | 'unlogged' = 'unlogged';
    if (log) {
      status = log.status ? 'taken' : 'missed';
    }

    const isToday = isSameDay(date, today);

    return { date, dateStr, status, isToday };
  });

  const getBoxStyle = (status: 'taken' | 'missed' | 'unlogged', isToday: boolean): React.CSSProperties => {
    const base: React.CSSProperties = {
      width: '2rem',
      height: '2rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: '"IBM Plex Mono", monospace',
      fontSize: '0.6875rem',
      fontWeight: 700,
      cursor: 'pointer',
      transition: 'transform 0.15s ease, box-shadow 0.15s ease',
      position: 'relative',
      flexShrink: 0,
      userSelect: 'none',
    };

    if (status === 'taken') {
      return {
        ...base,
        background: 'rgba(52, 211, 153, 0.18)',
        border: isToday ? '2px solid #34D399' : '1px solid rgba(52, 211, 153, 0.5)',
        color: '#34D399',
        boxShadow: isToday ? '0 0 0 2px rgba(52,211,153,0.3)' : 'none',
      };
    }
    if (status === 'missed') {
      return {
        ...base,
        background: 'rgba(239, 68, 68, 0.15)',
        border: isToday ? '2px solid #EF4444' : '1px solid rgba(239, 68, 68, 0.4)',
        color: '#EF4444',
        boxShadow: isToday ? '0 0 0 2px rgba(239,68,68,0.25)' : 'none',
      };
    }
    // unlogged
    return {
      ...base,
      background: '#1F2436',
      border: isToday ? '2px solid var(--coral)' : '1px solid #242833',
      color: isToday ? 'var(--coral)' : '#8B8F99',
      boxShadow: isToday ? '0 0 0 2px rgba(255,107,74,0.2)' : 'none',
    };
  };

  const takenCount = days.filter(d => d.status === 'taken').length;
  const missedCount = days.filter(d => d.status === 'missed').length;
  const rate = takenCount + missedCount > 0
    ? Math.round((takenCount / (takenCount + missedCount)) * 100)
    : 0;

  return (
    <div
      style={{
        background: 'var(--charcoal)',
        border: '1px solid var(--border)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* coral top strip */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'var(--coral)' }} />

      <div style={{ padding: '1.5rem' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h4
            style={{
              fontFamily: '"IBM Plex Mono", monospace',
              fontSize: '0.8125rem',
              fontWeight: 600,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--white)',
              margin: 0,
            }}
          >
            30-Day Compliance Matrix
          </h4>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: '0.6875rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Logged: {takenCount + missedCount}/30
            </span>
            <span
              style={{
                fontFamily: '"IBM Plex Mono", monospace',
                fontSize: '0.8125rem',
                fontWeight: 700,
                color: rate >= 85 ? '#34D399' : rate >= 60 ? '#F5A623' : '#EF4444',
                letterSpacing: '0.04em',
              }}
            >
              {rate}% adherence
            </span>
          </div>
        </div>

        {/* Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(10, 2rem)',
            gap: '0.375rem',
            justifyContent: 'center',
          }}
        >
          {days.map((day) => (
            <div
              key={day.dateStr}
              style={getBoxStyle(day.status, day.isToday)}
              title={`${format(day.date, 'MMM d, yyyy')} — ${day.status}`}
              onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.18)')}
              onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
            >
              {format(day.date, 'd')}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1.5rem',
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border)',
          }}
        >
          {[
            { bg: 'rgba(52,211,153,0.18)', border: 'rgba(52,211,153,0.5)', color: '#34D399', label: 'Dose Taken' },
            { bg: 'rgba(239,68,68,0.15)', border: 'rgba(239,68,68,0.4)', color: '#EF4444', label: 'Dose Missed' },
            { bg: '#1F2436', border: '#242833', color: '#8B8F99', label: 'No Telemetry' },
          ].map(({ bg, border, color, label }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div
                style={{
                  width: '0.875rem',
                  height: '0.875rem',
                  background: bg,
                  border: `1px solid ${border}`,
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontFamily: '"IBM Plex Mono", monospace',
                  fontSize: '0.6875rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color,
                }}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

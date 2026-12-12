import { Card, EmptyState } from './ui/index.js';
import { DAY_NAMES } from '../utils/format.js';

// entries: [{ _id, day, startTime, endTime, room, subject: { name, code, faculty? } }]
export default function TimetableWeek({ entries, today, showFaculty = false }) {
  if (!entries?.length) return <Card><EmptyState title="No timetable yet" hint="Your timetable will appear here once the administrator publishes it." /></Card>;
  const days = [1, 2, 3, 4, 5, 6, 0].filter((d) => d !== 0 || entries.some((e) => e.day === 0));
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {days.map((d) => {
        const list = entries.filter((e) => e.day === d);
        const isToday = d === today;
        return (
          <section key={d} className={`card p-4 ${isToday ? 'border-navy' : ''}`}>
            <header className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{DAY_NAMES[d]}</h3>
              {isToday && <span className="rounded-full bg-navy px-2 py-0.5 text-[11px] font-medium text-white">Today</span>}
            </header>
            {list.length ? (
              <ul className="space-y-2.5">
                {list.map((e) => (
                  <li key={e._id} className="flex gap-3 rounded-xl bg-canvas p-3">
                    <span className="w-[88px] shrink-0 text-xs tabular-nums text-ink-soft">{e.startTime} - {e.endTime}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{e.subject?.name}</p>
                      <p className="text-xs text-ink-muted">{e.subject?.code}{e.room ? ` · ${e.room}` : ''}{showFaculty && e.subject?.faculty?.user?.name ? ` · ${e.subject.faculty.user.name}` : ''}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="py-4 text-center text-sm text-ink-muted">No classes</p>}
          </section>
        );
      })}
    </div>
  );
}

import useFetch from '../../hooks/useFetch.js';
import { PageHeader, Async } from '../../components/ui/index.js';
import TimetableWeek from '../../components/TimetableWeek.jsx';

export default function FacultyTimetable() {
  const state = useFetch('/faculty/timetable');
  return (
    <div>
      <PageHeader title="Timetable" subtitle="Your weekly teaching schedule" />
      <Async state={state}>{(entries) => <TimetableWeek entries={entries} today={new Date().getDay()} />}</Async>
    </div>
  );
}

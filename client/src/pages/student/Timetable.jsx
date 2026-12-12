import useFetch from '../../hooks/useFetch.js';
import { PageHeader, Async } from '../../components/ui/index.js';
import TimetableWeek from '../../components/TimetableWeek.jsx';

export default function StudentTimetable() {
  const state = useFetch('/student/timetable');
  return (
    <div>
      <PageHeader title="My Timetable" subtitle="Weekly class schedule for your enrolled subjects" />
      <Async state={state}>{(d) => <TimetableWeek entries={d.entries} today={d.today} showFaculty />}</Async>
    </div>
  );
}

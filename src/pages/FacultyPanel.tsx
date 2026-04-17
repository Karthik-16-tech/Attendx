import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen, CalendarCheck2, Layers, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WeeklyAccordionTable } from "@/components/panels/WeeklyAccordionTable";
import {
  FACULTY_SECTIONS,
  FACULTY_SUBJECT,
  facultyAttendanceData,
  getAttendancePercentage,
} from "@/lib/panelData";

export default function FacultyPanel() {
  const navigate = useNavigate();
  const [selectedSection, setSelectedSection] = useState(FACULTY_SECTIONS[0]);

  const rows = useMemo(
    () =>
      facultyAttendanceData
        .filter((row) => row.section === selectedSection)
        .map((row, index) => ({
          id: `${row.week}-${row.date}-${index}`,
          week: row.week,
          date: row.date,
          day: row.day,
          section: row.section,
          subject: row.subject,
          totalStudents: row.totalStudents,
          studentsPresent: row.studentsPresent,
        })),
    [selectedSection],
  );

  const weeklyAverage = useMemo(() => {
    if (!rows.length) return 0;
    return Math.round(rows.reduce((acc, row) => acc + getAttendancePercentage(row), 0) / rows.length);
  }, [rows]);

  const lowDays = useMemo(
    () => rows.filter((row) => getAttendancePercentage(row) < 75).length,
    [rows],
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#0a1025,transparent_40%),radial-gradient(circle_at_bottom_right,#0f2f46,transparent_45%),linear-gradient(135deg,#030712,#0b1223_60%,#050b17)] p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-3xl border border-cyan-400/20 bg-slate-950/50 p-5 md:p-8 backdrop-blur-xl">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-cyan-300/80">Faculty Panel</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white">{FACULTY_SUBJECT} Smart Attendance Desk</h1>
              <p className="text-slate-400 mt-1">Subject-wise weekly attendance with expandable day-level records.</p>
            </div>
            <Button
              variant="outline"
              className="border-cyan-300/30 bg-slate-900/70 text-cyan-100 hover:bg-slate-800"
              onClick={() => navigate("/")}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-cyan-400/20 bg-slate-900/60 p-5">
            <div className="flex items-center gap-2 text-cyan-300 text-sm mb-2">
              <BookOpen className="h-4 w-4" />
              Subject
            </div>
            <p className="text-2xl font-semibold text-white">{FACULTY_SUBJECT}</p>
          </div>
          <div className="rounded-2xl border border-cyan-400/20 bg-slate-900/60 p-5">
            <div className="flex items-center gap-2 text-cyan-300 text-sm mb-2">
              <Users className="h-4 w-4" />
              Total Students
            </div>
            <p className="text-2xl font-semibold text-white">60</p>
          </div>
          <div className="rounded-2xl border border-cyan-400/20 bg-slate-900/60 p-5">
            <div className="flex items-center gap-2 text-cyan-300 text-sm mb-2">
              <CalendarCheck2 className="h-4 w-4" />
              Average Attendance
            </div>
            <p className="text-2xl font-semibold text-white">{weeklyAverage}%</p>
          </div>
          <div className="rounded-2xl border border-cyan-400/20 bg-slate-900/60 p-5">
            <div className="flex items-center gap-2 text-cyan-300 text-sm mb-2">
              <Layers className="h-4 w-4" />
              Low Attendance Days
            </div>
            <p className="text-2xl font-semibold text-rose-300">{lowDays}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-cyan-400/20 bg-slate-950/45 p-4 md:p-6 backdrop-blur-xl">
          <div className="flex flex-wrap gap-2 mb-5">
            {FACULTY_SECTIONS.map((section) => (
              <button
                key={section}
                type="button"
                onClick={() => setSelectedSection(section)}
                className={`px-4 py-2 rounded-xl border text-sm transition-all duration-300 ${
                  selectedSection === section
                    ? "border-cyan-300/60 bg-cyan-400/20 text-cyan-100"
                    : "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-cyan-400/40"
                }`}
              >
                {section}
              </button>
            ))}
          </div>

          <WeeklyAccordionTable rows={rows} />
        </div>
      </div>
    </div>
  );
}

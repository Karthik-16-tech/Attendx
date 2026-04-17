import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Download,
  Filter,
  Search,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WeeklyAccordionTable } from "@/components/panels/WeeklyAccordionTable";
import { getAttendancePercentage, hodAttendanceData } from "@/lib/panelData";

function attendanceBand(percent: number): string {
  if (percent > 85) return "Excellent";
  if (percent >= 75) return "Moderate";
  return "Critical";
}

export default function HodPanel() {
  const navigate = useNavigate();
  const [department, setDepartment] = useState("All");
  const [year, setYear] = useState("All");
  const [section, setSection] = useState("All");
  const [subject, setSubject] = useState("All");
  const [search, setSearch] = useState("");

  const departments = ["All", ...new Set(hodAttendanceData.map((row) => row.department))];
  const years = ["All", ...new Set(hodAttendanceData.map((row) => row.year))];
  const sections = ["All", ...new Set(hodAttendanceData.map((row) => row.section))];
  const subjects = ["All", ...new Set(hodAttendanceData.map((row) => row.subject))];

  const filtered = useMemo(
    () =>
      hodAttendanceData.filter((row) => {
        if (department !== "All" && row.department !== department) return false;
        if (year !== "All" && row.year !== year) return false;
        if (section !== "All" && row.section !== section) return false;
        if (subject !== "All" && row.subject !== subject) return false;

        if (search.trim()) {
          const text = `${row.department} ${row.year} ${row.section} ${row.subject} ${row.week} ${row.date}`.toLowerCase();
          return text.includes(search.trim().toLowerCase());
        }

        return true;
      }),
    [department, year, section, subject, search],
  );

  const rows = useMemo(
    () =>
      filtered.map((row, index) => ({
        id: `${row.week}-${row.section}-${row.subject}-${row.date}-${index}`,
        week: row.week,
        date: row.date,
        day: row.day,
        section: `${row.department}-${row.year}-${row.section}`,
        subject: row.subject,
        totalStudents: row.totalStudents,
        studentsPresent: row.studentsPresent,
      })),
    [filtered],
  );

  const totalClasses = filtered.length;

  const averageAttendance = useMemo(() => {
    if (!filtered.length) return 0;
    return Math.round(filtered.reduce((acc, row) => acc + getAttendancePercentage(row), 0) / filtered.length);
  }, [filtered]);

  const lowAlerts = useMemo(() => filtered.filter((row) => getAttendancePercentage(row) < 75).length, [filtered]);

  const bestSection = useMemo(() => {
    const bySection: Record<string, { total: number; count: number }> = {};

    filtered.forEach((row) => {
      const sectionKey = `${row.department}-${row.year}-${row.section}`;
      if (!bySection[sectionKey]) {
        bySection[sectionKey] = { total: 0, count: 0 };
      }
      bySection[sectionKey].total += getAttendancePercentage(row);
      bySection[sectionKey].count += 1;
    });

    const ranked = Object.entries(bySection)
      .map(([name, values]) => ({
        name,
        average: Math.round(values.total / values.count),
      }))
      .sort((a, b) => b.average - a.average);

    return ranked[0] ?? { name: "-", average: 0 };
  }, [filtered]);

  const lineData = useMemo(() => {
    const byWeek: Record<string, { total: number; count: number }> = {};
    filtered.forEach((row) => {
      if (!byWeek[row.week]) byWeek[row.week] = { total: 0, count: 0 };
      byWeek[row.week].total += getAttendancePercentage(row);
      byWeek[row.week].count += 1;
    });

    return Object.entries(byWeek).map(([week, values]) => ({
      week,
      attendance: Math.round(values.total / values.count),
      target: 75,
    }));
  }, [filtered]);

  const barData = useMemo(() => {
    const bySection: Record<string, { total: number; count: number }> = {};
    filtered.forEach((row) => {
      const key = `${row.department}-${row.section}`;
      if (!bySection[key]) bySection[key] = { total: 0, count: 0 };
      bySection[key].total += getAttendancePercentage(row);
      bySection[key].count += 1;
    });

    return Object.entries(bySection)
      .map(([name, values]) => ({
        section: name,
        attendance: Math.round(values.total / values.count),
      }))
      .slice(0, 8);
  }, [filtered]);

  const exportCsv = () => {
    const head = [
      "Week",
      "Department",
      "Year",
      "Section",
      "Subject",
      "Date",
      "Day",
      "Total Students",
      "Students Present",
      "Attendance %",
      "Band",
    ];

    const csvRows = filtered.map((row) => {
      const pct = getAttendancePercentage(row);
      return [
        row.week,
        row.department,
        row.year,
        row.section,
        row.subject,
        row.date,
        row.day,
        row.totalStudents,
        row.studentsPresent,
        pct,
        attendanceBand(pct),
      ].join(",");
    });

    const csv = [head.join(","), ...csvRows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "hod-attendance-report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_5%_10%,#113f67,transparent_28%),radial-gradient(circle_at_90%_15%,#1a1f6f,transparent_30%),linear-gradient(145deg,#020617,#050d1f,#020617)] p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-3xl border border-cyan-400/20 bg-slate-950/55 p-5 md:p-8 backdrop-blur-xl">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-cyan-300/80">HOD Intelligence Panel</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white">Department Attendance Command Center</h1>
              <p className="text-slate-400 mt-1">Monitor every class, subject, and section with week-wise expandable records.</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="border-cyan-300/30 bg-slate-900/70 text-cyan-100 hover:bg-slate-800"
                onClick={exportCsv}
              >
                <Download className="mr-2 h-4 w-4" />
                Export CSV
              </Button>
              <Button
                variant="outline"
                className="border-cyan-300/30 bg-slate-900/70 text-cyan-100 hover:bg-slate-800"
                onClick={() => window.print()}
              >
                <Download className="mr-2 h-4 w-4" />
                Export PDF
              </Button>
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-cyan-400/20 bg-slate-900/65 p-5">
            <p className="text-sm text-cyan-300 mb-2">Total Classes Conducted</p>
            <p className="text-3xl font-bold text-white">{totalClasses}</p>
          </div>
          <div className="rounded-2xl border border-cyan-400/20 bg-slate-900/65 p-5">
            <p className="text-sm text-cyan-300 mb-2">Average Attendance</p>
            <p className="text-3xl font-bold text-white">{averageAttendance}%</p>
          </div>
          <div className="rounded-2xl border border-cyan-400/20 bg-slate-900/65 p-5">
            <div className="flex items-center gap-2 text-sm text-cyan-300 mb-2">
              <AlertTriangle className="h-4 w-4 text-rose-300" />
              Low Attendance Alerts
            </div>
            <p className="text-3xl font-bold text-rose-300">{lowAlerts}</p>
          </div>
          <div className="rounded-2xl border border-cyan-400/20 bg-slate-900/65 p-5">
            <div className="flex items-center gap-2 text-sm text-cyan-300 mb-2">
              <Trophy className="h-4 w-4 text-emerald-300" />
              Best Performing Section
            </div>
            <p className="text-lg font-semibold text-white">{bestSection.name}</p>
            <p className="text-sm text-emerald-300">{bestSection.average}%</p>
          </div>
        </div>

        <div className="rounded-2xl border border-cyan-400/20 bg-slate-950/50 p-4 md:p-6 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-cyan-200 mb-4 text-sm">
            <Filter className="h-4 w-4" />
            Filters
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="h-11 rounded-xl border border-slate-700 bg-slate-900/80 px-3 text-slate-100"
            >
              {departments.map((value) => (
                <option key={value} value={value}>
                  Department: {value}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="h-11 rounded-xl border border-slate-700 bg-slate-900/80 px-3 text-slate-100"
            >
              {years.map((value) => (
                <option key={value} value={value}>
                  Year: {value}
                </option>
              ))}
            </select>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="h-11 rounded-xl border border-slate-700 bg-slate-900/80 px-3 text-slate-100"
            >
              {sections.map((value) => (
                <option key={value} value={value}>
                  Section: {value}
                </option>
              ))}
            </select>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-11 rounded-xl border border-slate-700 bg-slate-900/80 px-3 text-slate-100"
            >
              {subjects.map((value) => (
                <option key={value} value={value}>
                  Subject: {value}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search section, subject, week"
                className="h-11 pl-9 bg-slate-900/80 border-slate-700 text-slate-100"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-cyan-400/20 bg-slate-950/55 p-4 md:p-5">
            <div className="flex items-center gap-2 text-cyan-200 mb-3">
              <BarChart3 className="h-4 w-4" />
              Weekly Attendance Trend
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={lineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="week" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" domain={[50, 100]} />
                  <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
                  <Line type="monotone" dataKey="target" stroke="#f97316" strokeDasharray="4 4" dot={false} />
                  <Line type="monotone" dataKey="attendance" stroke="#22d3ee" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-cyan-400/20 bg-slate-950/55 p-4 md:p-5">
            <div className="flex items-center gap-2 text-cyan-200 mb-3">
              <ShieldCheck className="h-4 w-4" />
              Section Comparison
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="section" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" domain={[50, 100]} />
                  <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
                  <Bar dataKey="attendance" radius={[8, 8, 0, 0]} fill="#06b6d4" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <WeeklyAccordionTable rows={rows} includeSection />
      </div>
    </div>
  );
}

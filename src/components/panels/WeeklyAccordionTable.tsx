import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { getAbsentCount, getAttendancePercentage } from "@/lib/panelData";

export interface WeeklyRow {
  id: string;
  week: string;
  date: string;
  day: string;
  section?: string;
  subject: string;
  totalStudents: number;
  studentsPresent: number;
}

interface WeeklyAccordionTableProps {
  rows: WeeklyRow[];
  includeSection?: boolean;
}

function percentColor(value: number): string {
  if (value > 85) return "text-emerald-300";
  if (value >= 75) return "text-amber-300";
  return "text-rose-300";
}

export function WeeklyAccordionTable({ rows, includeSection = false }: WeeklyAccordionTableProps) {
  const [openWeeks, setOpenWeeks] = useState<Record<string, boolean>>({ "Week 1": true });

  const grouped = useMemo(() => {
    const out: Record<string, WeeklyRow[]> = {};
    for (const row of rows) {
      if (!out[row.week]) {
        out[row.week] = [];
      }
      out[row.week].push(row);
    }
    return out;
  }, [rows]);

  const weekNames = useMemo(() => Object.keys(grouped), [grouped]);

  return (
    <div className="rounded-2xl border border-cyan-400/20 bg-slate-950/55 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[920px]">
          <thead className="bg-slate-900/80 text-slate-300 uppercase text-xs tracking-wider">
            <tr>
              <th className="px-4 py-3 text-left">Week</th>
              {includeSection && <th className="px-4 py-3 text-left">Section</th>}
              <th className="px-4 py-3 text-left">Date</th>
              <th className="px-4 py-3 text-left">Day</th>
              <th className="px-4 py-3 text-left">Subject</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Present</th>
              <th className="px-4 py-3 text-right">Absent</th>
              <th className="px-4 py-3 text-right">Attendance %</th>
            </tr>
          </thead>
          <tbody>
            {weekNames.map((week) => {
              const weekRows = grouped[week];
              const weekAvg = Math.round(
                weekRows.reduce((acc, row) => acc + getAttendancePercentage(row), 0) / weekRows.length,
              );

              return (
                <Fragment key={week}>
                  <tr
                    key={`${week}-header`}
                    className="border-y border-cyan-400/15 bg-slate-900/60 cursor-pointer"
                    onClick={() =>
                      setOpenWeeks((prev) => ({
                        ...prev,
                        [week]: !prev[week],
                      }))
                    }
                  >
                    <td className="px-4 py-4 font-semibold text-cyan-100">
                      <div className="flex items-center gap-2">
                        {openWeeks[week] ? (
                          <ChevronDown className="h-4 w-4 text-cyan-300" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-cyan-300" />
                        )}
                        {week}
                      </div>
                    </td>
                    {includeSection && <td className="px-4 py-4 text-slate-400">All</td>}
                    <td className="px-4 py-4 text-slate-400">Weekly Summary</td>
                    <td className="px-4 py-4 text-slate-400">-</td>
                    <td className="px-4 py-4 text-slate-400">-</td>
                    <td className="px-4 py-4 text-right text-slate-300">
                      {weekRows.reduce((acc, row) => acc + row.totalStudents, 0)}
                    </td>
                    <td className="px-4 py-4 text-right text-slate-100">
                      {weekRows.reduce((acc, row) => acc + row.studentsPresent, 0)}
                    </td>
                    <td className="px-4 py-4 text-right text-slate-300">
                      {weekRows.reduce((acc, row) => acc + getAbsentCount(row), 0)}
                    </td>
                    <td className={`px-4 py-4 text-right font-semibold ${percentColor(weekAvg)}`}>
                      {weekAvg}%
                    </td>
                  </tr>

                  <tr key={`${week}-content`} className="border-b border-cyan-400/10">
                    <td colSpan={includeSection ? 9 : 8} className="p-0">
                      <div
                        className={`grid transition-all duration-500 ease-in-out ${
                          openWeeks[week] ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                        }`}
                      >
                        <div className="overflow-hidden">
                          <table className="w-full text-sm">
                            <tbody>
                              {weekRows.map((row) => {
                                const pct = getAttendancePercentage(row);
                                const absent = getAbsentCount(row);
                                const lowAttendance = pct < 75;

                                return (
                                  <tr
                                    key={row.id}
                                    className={`border-b border-slate-800/70 ${
                                      lowAttendance ? "bg-rose-500/8" : "bg-slate-950/40"
                                    }`}
                                  >
                                    <td className="px-4 py-3 text-slate-500">{row.week}</td>
                                    {includeSection && <td className="px-4 py-3 text-slate-200">{row.section}</td>}
                                    <td className="px-4 py-3 text-slate-200">{row.date}</td>
                                    <td className="px-4 py-3 text-slate-300">{row.day}</td>
                                    <td className="px-4 py-3 text-slate-100">{row.subject}</td>
                                    <td className="px-4 py-3 text-right text-slate-300">{row.totalStudents}</td>
                                    <td className="px-4 py-3 text-right text-emerald-300">{row.studentsPresent}</td>
                                    <td className="px-4 py-3 text-right text-rose-300">{absent}</td>
                                    <td className={`px-4 py-3 text-right font-semibold ${percentColor(pct)}`}>
                                      {pct}%
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </td>
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export type DayName = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT";

export interface FacultyAttendanceRecord {
  week: string;
  date: string;
  day: DayName;
  section: string;
  subject: string;
  totalStudents: number;
  studentsPresent: number;
}

export interface HodAttendanceRecord extends FacultyAttendanceRecord {
  department: string;
  year: "1st" | "2nd" | "3rd";
}

const CALENDAR = [
  {
    week: "Week 1",
    dates: [
      { date: "Jan 20", day: "MON" },
      { date: "Jan 21", day: "TUE" },
      { date: "Jan 22", day: "WED" },
      { date: "Jan 23", day: "THU" },
      { date: "Jan 24", day: "FRI" },
      { date: "Jan 25", day: "SAT" },
    ],
  },
  {
    week: "Week 2",
    dates: [
      { date: "Jan 27", day: "MON" },
      { date: "Jan 28", day: "TUE" },
      { date: "Jan 29", day: "WED" },
      { date: "Jan 30", day: "THU" },
      { date: "Jan 31", day: "FRI" },
      { date: "Feb 01", day: "SAT" },
    ],
  },
  {
    week: "Week 3",
    dates: [
      { date: "Feb 03", day: "MON" },
      { date: "Feb 04", day: "TUE" },
      { date: "Feb 05", day: "WED" },
      { date: "Feb 06", day: "THU" },
      { date: "Feb 07", day: "FRI" },
      { date: "Feb 08", day: "SAT" },
    ],
  },
  {
    week: "Week 4",
    dates: [
      { date: "Feb 10", day: "MON" },
      { date: "Feb 11", day: "TUE" },
      { date: "Feb 12", day: "WED" },
      { date: "Feb 13", day: "THU" },
      { date: "Feb 14", day: "FRI" },
      { date: "Feb 15", day: "SAT" },
    ],
  },
] as const;

const FACULTY_BASE_BY_SECTION: Record<string, number[]> = {
  "2nd Year - Section A": [53, 55, 50, 54, 56, 49, 57, 52, 54, 55, 53, 58, 56, 52, 54, 55, 57, 53, 58, 55, 51, 54, 52, 57],
  "2nd Year - Section B": [48, 50, 47, 52, 49, 46, 51, 53, 48, 50, 47, 49, 52, 50, 48, 47, 53, 49, 50, 51, 47, 48, 49, 52],
  "2nd Year - Section C": [44, 46, 43, 45, 47, 42, 46, 48, 45, 44, 43, 47, 45, 46, 44, 42, 48, 45, 46, 47, 43, 44, 45, 46],
};

const HOD_SECTIONS = [
  { department: "CSE", year: "2nd", section: "A", total: 60 },
  { department: "CSE", year: "2nd", section: "B", total: 60 },
  { department: "CSE", year: "2nd", section: "C", total: 60 },
  { department: "CSE", year: "3rd", section: "A", total: 58 },
  { department: "ECE", year: "2nd", section: "A", total: 62 },
  { department: "ECE", year: "3rd", section: "B", total: 59 },
] as const;

const HOD_SUBJECTS = ["DBMS", "DAA", "MP", "FLAT"] as const;

function buildFacultyData(subject: string): FacultyAttendanceRecord[] {
  const rows: FacultyAttendanceRecord[] = [];
  Object.entries(FACULTY_BASE_BY_SECTION).forEach(([section, values]) => {
    let index = 0;
    CALENDAR.forEach((weekInfo) => {
      weekInfo.dates.forEach((slot) => {
        rows.push({
          week: weekInfo.week,
          date: slot.date,
          day: slot.day,
          section,
          subject,
          totalStudents: 60,
          studentsPresent: values[index],
        });
        index += 1;
      });
    });
  });

  return rows;
}

function buildHodData(): HodAttendanceRecord[] {
  const records: HodAttendanceRecord[] = [];

  HOD_SECTIONS.forEach((sectionInfo, sectionIdx) => {
    CALENDAR.forEach((weekInfo, weekIdx) => {
      weekInfo.dates.forEach((slot, dayIdx) => {
        HOD_SUBJECTS.forEach((subject, subjectIdx) => {
          const pattern = (sectionIdx * 7 + weekIdx * 5 + dayIdx * 3 + subjectIdx * 4) % 17;
          const present = Math.max(34, sectionInfo.total - (pattern + 2));

          records.push({
            week: weekInfo.week,
            date: slot.date,
            day: slot.day,
            department: sectionInfo.department,
            year: sectionInfo.year as "1st" | "2nd" | "3rd",
            section: sectionInfo.section,
            subject,
            totalStudents: sectionInfo.total,
            studentsPresent: present,
          });
        });
      });
    });
  });

  return records;
}

export const FACULTY_SUBJECT = "DBMS";
export const FACULTY_SECTIONS = Object.keys(FACULTY_BASE_BY_SECTION);
export const facultyAttendanceData = buildFacultyData(FACULTY_SUBJECT);
export const hodAttendanceData = buildHodData();

export function getAbsentCount(record: { totalStudents: number; studentsPresent: number }): number {
  return Math.max(0, record.totalStudents - record.studentsPresent);
}

export function getAttendancePercentage(record: { totalStudents: number; studentsPresent: number }): number {
  if (!record.totalStudents) {
    return 0;
  }

  return Math.round((record.studentsPresent / record.totalStudents) * 100);
}

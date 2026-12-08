import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ApiError, apiRequest } from "../../shared/api/client";

type Employee = { member_id: string; user_id: string; role: string; display_name: string | null; email: string; employee_code: string; contact_phone: string; position: string; employment_status: "active" | "suspended" | "resigned"; started_on: string | null; starting_salary: string; current_address: string; current_district: string; current_province: string; emergency_contact_name: string; emergency_contact_phone: string; branch_id: string; branch_name: string; pay_rate: string; monthly_salary: string; pay_basis: "daily" | "hourly" | "monthly"; hourly_rate: string; overtime_multiplier: string; weekly_holiday: number | null; photo_data: string };
type Attendance = { id: string; member_id: string; work_date: string; check_in: string | null; check_out: string | null; attendance_status: "present" | "absent" | "leave"; leave_type: string | null; leave_quantity: string; leave_unit: "day" | "hour"; note: string; employee_name: string };
type Shift = { id: string; member_id: string; shift_date: string; start_time: string; end_time: string; note: string; employee_name: string };
type Adjustment = { id: string; member_id: string; pay_month: string; adjustment_type: "bonus" | "deduction"; amount: string; note: string; employee_name: string };
type PayrollLine = { member_id: string; name: string; pay_basis: "daily" | "monthly" | "hourly"; work_days: number; hours_worked: number; overtime_hours: number; pay_rate: number; base_pay: number; absence_deduction: number; overtime_pay: number; bonus: number; other_deductions: number; net: number };
type Payroll = { id: string; pay_month: string; total_amount: string; detail: PayrollLine[]; created_at: string };
type Data = { employees: Employee[]; attendance: Attendance[]; shifts: Shift[]; adjustments: Adjustment[]; payroll: Payroll[]; branches: Array<{ id: string; name: string }>; today: string };
type DailyReport = { member_id: string; employee_name: string; work_date: string; attendance_status: "present" | "absent" | "leave" | "not_recorded"; leave_type: string | null; leave_quantity: string; leave_unit: "day" | "hour"; note: string; check_in: string | null; check_out: string | null; hours_worked: string; scheduled_hours: string; overtime_hours: string };
type WorkReport = { from: string; to: string; daily: DailyReport[] };

const clockTime = (value: string | null) => value ? new Date(value).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }) : "—";
const attendanceLabel = (status: DailyReport["attendance_status"]) => ({ present: "มาทำงาน", absent: "ขาดงาน", leave: "วันลาพัก", not_recorded: "ยังไม่ลงเวลา" })[status];
const leaveTypes = [
  ["annual", "ลาพักประจำปี"], ["personal", "ลากิจ"], ["bereavement", "ลาสูญเสีย/งานศพ"],
  ["fever", "ลาป่วย (เป็นไข้)"], ["sick", "ลาป่วย"], ["wedding", "ลางานแต่ง"],
  ["childbirth", "ลาคลอด"], ["spouse_birth", "ลาเมื่อภรรยาคลอดบุตร"], ["parent_care", "ลาดูแลพ่อแม่ป่วย"],
  ["unspecified", "ลาไม่ระบุเหตุผล"], ["emergency", "ลากะทันหัน/ฉุกเฉิน"], ["other", "อื่น ๆ"],
] as const;
const leaveTypeLabel = (value: string | null | undefined) => leaveTypes.find(([key]) => key === value)?.[1] || "วันลาพัก";
function downloadWorkReport(rows: DailyReport[], month: string) {
  const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
  const records = [["วันที่", "พนักงาน", "สถานะ", "จำนวนวัน/ชั่วโมงลา", "หมายเหตุ", "เวลาเข้า", "เวลาออก", "ชั่วโมงจริง", "ชั่วโมงตามกะ", "ล่วงเวลา"], ...rows.map((row) => [row.work_date, row.employee_name, row.attendance_status === "leave" ? leaveTypeLabel(row.leave_type) : attendanceLabel(row.attendance_status), row.attendance_status === "leave" ? `${compactDecimal(row.leave_quantity || "1")} ${row.leave_unit === "hour" ? "ชั่วโมง" : "วัน"}` : "", row.note, clockTime(row.check_in), clockTime(row.check_out), row.hours_worked, row.scheduled_hours, row.overtime_hours])];
  const csv = `\uFEFF${records.map((record) => record.map(quote).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a"); link.href = url; link.download = `personnel-work-report-${month.slice(0, 7)}.csv`; link.click(); URL.revokeObjectURL(url);
}

const money = (value: number | string) => Number(value || 0).toLocaleString("th-TH", { maximumFractionDigits: 2 });
const formatGroupedNumber = (value: string) => {
  const cleaned = value.replace(/[^\d.]/g, "");
  if (!cleaned) return "";
  const [integer = "", ...fractionParts] = cleaned.split(".");
  const groupedInteger = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fraction = fractionParts.join("").slice(0, 2);
  return `${groupedInteger}${cleaned.includes(".") ? `.${fraction}` : ""}`;
};
const cleanGroupedNumber = (value: FormDataEntryValue | null) => String(value ?? "").replaceAll(",", "");
const compactDecimal = (value: string | number) => String(value).replace(/\.0+$/, "");
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const dateLabel = (value: string) => { const [year, month, day] = value.split("-"); return `${day}/${month}/${year}`; };
const durationLabel = (hours: number) => { const minutes = Math.max(0, Math.round(hours * 60)); return `${Math.floor(minutes / 60)} ชม. ${minutes % 60 ? `${minutes % 60} นาที` : ""}`.trim(); };
const monthNow = () => `${today().slice(0, 7)}-01`;
const monthEnd = (month: string) => { const [year, number] = month.slice(0, 7).split("-").map(Number); return new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10); };
const roleName = (role: string) => ({ owner: "เจ้าของร้าน", cook: "ครัว", waiter: "เสิร์ฟ", staff: "พนักงาน" }[role] || role);
const personnelSections = [
  ["employee-profile", "ข้อมูลพนักงาน"], ["shift-schedule", "ตารางเวลาทำงาน"], ["attendance-record", "บันทึกเวลาเข้า–ออก"],
  ["report-summary", "สรุปวันและชั่วโมงทำงาน"], ["leave-days", "วันลาพักและวันหยุด"], ["overtime-calculation", "คำนวณ OT และเวลาล่วงเวลา"],
  ["salary-calculation", "คำนวณค่าแรงและเงินเดือน"], ["payroll-payment", "จ่ายเงินเดือนและใบแจ้งเงินเดือน"],
  ["personnel-report", "รายงานบุคลากร"],
] as const;

export default function PersonnelPage({ restaurantId, canManage }: { restaurantId: string; canManage: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [memberId, setMemberId] = useState("");
  const [reportMemberId, setReportMemberId] = useState("");
  const [shiftDate, setShiftDate] = useState(today);
  const [shiftStart, setShiftStart] = useState("09:00");
  const [shiftEnd, setShiftEnd] = useState("18:00");
  const [workDate, setWorkDate] = useState(today);
  const [leaveStartDate, setLeaveStartDate] = useState(today);
  const [leaveEndDate, setLeaveEndDate] = useState(today);
  const [leaveUnit, setLeaveUnit] = useState<"day" | "hour">("day");
  const [leaveQuantity, setLeaveQuantity] = useState("1");
  const [leaveQuantityTouched, setLeaveQuantityTouched] = useState(false);
  const [leaveType, setLeaveType] = useState<(typeof leaveTypes)[number][0]>("annual");
  const [leaveNote, setLeaveNote] = useState("");
  const [payMonth, setPayMonth] = useState(monthNow);
  const [reportMonth, setReportMonth] = useState(monthNow);
  const [workReport, setWorkReport] = useState<WorkReport | null>(null);
  const [payrollReport, setPayrollReport] = useState<WorkReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportRevision, setReportRevision] = useState(0);
  const [adjustType, setAdjustType] = useState<"bonus" | "deduction">("bonus");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustNote, setAdjustNote] = useState("");
  const [inviteRole, setInviteRole] = useState<"staff" | "cook" | "waiter">("staff");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteUrl, setInviteUrl] = useState("");
  const [hoveredSection, setHoveredSection] = useState<string | null>(null);
  const [routeSection, setRouteSection] = useState<string | null>(() => new URLSearchParams(window.location.search).get("section"));
  const employeeById = useMemo(() => new Map((data?.employees || []).map((employee) => [employee.member_id, employee])), [data]);

  useEffect(() => {
    const syncSection = () => setRouteSection(new URLSearchParams(window.location.search).get("section"));
    window.addEventListener("popstate", syncSection);
    return () => window.removeEventListener("popstate", syncSection);
  }, []);

  async function refresh() {
    const result = await apiRequest<Data & { ok: true }>(`/api/restaurants/${restaurantId}/personnel`);
    setData(result);
    const defaultMemberId = result.employees.find((employee) => employee.role !== "owner")?.member_id || result.employees[0]?.member_id || "";
    setMemberId((current) => result.employees.some((employee) => employee.member_id === current) ? current : defaultMemberId);
    setReportMemberId((current) => result.employees.some((employee) => employee.member_id === current) ? current : defaultMemberId);
  }
  useEffect(() => { let cancelled = false; apiRequest<Data & { ok: true }>(`/api/restaurants/${restaurantId}/personnel`).then((result) => { if (!cancelled) { setData(result); const defaultMemberId = result.employees.find((employee) => employee.role !== "owner")?.member_id || result.employees[0]?.member_id || ""; setMemberId(defaultMemberId); setReportMemberId(defaultMemberId); } }).catch((cause) => { if (!cancelled) setError(cause instanceof ApiError ? `โหลดข้อมูลบุคลากรไม่สำเร็จ (${cause.code})` : "โหลดข้อมูลบุคลากรไม่สำเร็จ"); }); return () => { cancelled = true; }; }, [restaurantId]);
  useEffect(() => {
    let cancelled = false;
    setReportLoading(true); setReportError("");
    const load = (period: string) => apiRequest<WorkReport>(`/api/restaurants/${restaurantId}/personnel/reports?from=${period}&to=${monthEnd(period)}`);
    Promise.all([load(reportMonth), load(payMonth)]).then(([report, payroll]) => { if (!cancelled) { setWorkReport(report); setPayrollReport(payroll); } }).catch((cause) => { if (!cancelled) setReportError(cause instanceof ApiError ? `โหลดรายงานเวลาทำงานไม่สำเร็จ (${cause.code})` : "โหลดรายงานเวลาทำงานไม่สำเร็จ"); }).finally(() => { if (!cancelled) setReportLoading(false); });
    return () => { cancelled = true; };
  }, [restaurantId, reportMonth, payMonth, reportRevision]);
  async function mutate(path: string, method: "POST" | "PUT" | "DELETE", body?: unknown) {
    if (!canManage || busy) return;
    setBusy(true); setError(""); setNotice("");
    try { await apiRequest(`/api/restaurants/${restaurantId}/personnel${path}`, { method, ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) }); await refresh(); setReportRevision((revision) => revision + 1); setNotice("บันทึกข้อมูลแล้ว"); }
    catch (cause) { setError(cause instanceof ApiError ? `บันทึกไม่สำเร็จ (${cause.code})` : "บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง"); }
    finally { setBusy(false); }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>, employee: Employee) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    await mutate(`/employees/${employee.member_id}`, "PUT", { display_name: form.get("display_name"), employee_code: form.get("employee_code"), contact_phone: form.get("contact_phone"), current_address: form.get("current_address"), current_district: form.get("current_district"), current_province: form.get("current_province"), emergency_contact_name: form.get("emergency_contact_name"), emergency_contact_phone: form.get("emergency_contact_phone"), starting_salary: Number(cleanGroupedNumber(form.get("starting_salary"))) || 0, branch_id: form.get("branch_id") || null, position: form.get("position"), employment_status: form.get("employment_status"), started_on: form.get("started_on") || null, pay_rate: Number(form.get("pay_rate")) || 0, pay_basis: form.get("pay_basis"), weekly_holiday: form.get("weekly_holiday") === "" ? null : Number(form.get("weekly_holiday")), photo_data: form.get("photo_data") || "", overtime_multiplier: Number(form.get("overtime_multiplier")) || 1 });
  }
  async function addShift(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); await mutate("/shifts", "POST", { member_id: form.get("member_id"), shift_date: form.get("shift_date"), start_time: form.get("start_time"), end_time: form.get("end_time"), note: form.get("note") }); }
  async function addAdjustment(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (!memberId) return; await mutate("/adjustments", "POST", { member_id: memberId, pay_month: payMonth, adjustment_type: adjustType, amount: Number(adjustAmount), note: adjustNote }); if (!error) { setAdjustAmount(""); setAdjustNote(""); } }
  async function runPayroll() { await mutate("/payroll", "POST", { pay_month: payMonth }); }
  async function attendance(action: "check_in" | "check_out" | "absent" | "leave") { if (!memberId) return; await mutate("/attendance", "POST", action === "leave" ? { member_id: memberId, action, from_date: leaveStartDate, to_date: leaveEndDate, leave_quantity: leaveQuantityValue, leave_unit: leaveUnit, leave_type: leaveType, note: leaveNote } : { member_id: memberId, work_date: workDate, action }); }
  async function createEmployeeInvite() {
    if (!canManage || inviteBusy) return;
    setInviteBusy(true); setError(""); setInviteUrl("");
    try {
      const result = await apiRequest<{ invite: { token: string } }>(`/api/restaurants/${restaurantId}/invites`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: inviteRole }) });
      setInviteUrl(`${window.location.origin}/join/${result.invite.token}`);
      setNotice("สร้างลิงก์เชิญพนักงานแล้ว");
    } catch (cause) { setError(cause instanceof ApiError ? `สร้างบัญชีเชิญไม่สำเร็จ (${cause.code})` : "สร้างบัญชีเชิญไม่สำเร็จ"); }
    finally { setInviteBusy(false); }
  }
  async function copyEmployeeInvite() {
    if (!inviteUrl) return;
    try { await navigator.clipboard.writeText(inviteUrl); setNotice("คัดลอกลิงก์บัญชีพนักงานแล้ว"); }
    catch { setError(`คัดลอกลิงก์นี้ด้วยตนเอง: ${inviteUrl}`); }
  }

  const monthAdjustments = data?.adjustments.filter((item) => item.pay_month === payMonth) || [];
  const payrollDaily = payrollReport?.daily || [];
  const preview = (data?.employees || []).filter((employee) => employee.role !== "owner" && employee.employment_status === "active").map((employee) => {
    const rows = payrollDaily.filter((item) => item.member_id === employee.member_id);
    const workDays = rows.filter((item) => item.check_in !== null).length;
    const absentDays = rows.filter((item) => item.attendance_status === "absent").length;
    const hoursWorked = rows.reduce((sum, item) => sum + Number(item.hours_worked), 0);
    const overtimeHours = rows.reduce((sum, item) => sum + Number(item.overtime_hours), 0);
    const bonus = monthAdjustments.filter((item) => item.member_id === employee.member_id && item.adjustment_type === "bonus").reduce((sum, item) => sum + Number(item.amount), 0);
    const deductions = monthAdjustments.filter((item) => item.member_id === employee.member_id && item.adjustment_type === "deduction").reduce((sum, item) => sum + Number(item.amount), 0);
    const rate = Number(employee.pay_rate), factor = Number(employee.overtime_multiplier);
    const absenceDeduction = employee.pay_basis === "monthly" ? rate / 30 * absentDays : 0;
    const basePay = employee.pay_basis === "hourly" ? Math.max(0, hoursWorked - overtimeHours) * rate : employee.pay_basis === "daily" ? workDays * rate : rate;
    const overtimeRate = employee.pay_basis === "hourly" ? rate : rate / (employee.pay_basis === "daily" ? 8 : 240);
    const overtimePay = overtimeHours * overtimeRate * factor;
    const net = basePay + overtimePay - absenceDeduction + bonus - deductions;
    return { employee, workDays, absentDays, hoursWorked, overtimeHours, basePay, absenceDeduction, overtimePay, bonus, deductions, net: Math.max(0, Math.round(net * 100) / 100) };
  });
  const reportSummary = useMemo(() => {
    const grouped = new Map<string, { member_id: string; name: string; work_days: number; absent_days: number; leave_days: number; hours: number; scheduled: number; overtime: number }>();
    for (const row of workReport?.daily || []) {
      const summary = grouped.get(row.member_id) || { member_id: row.member_id, name: row.employee_name, work_days: 0, absent_days: 0, leave_days: 0, hours: 0, scheduled: 0, overtime: 0 };
      if (row.check_in) summary.work_days += 1;
      if (row.attendance_status === "absent") summary.absent_days += 1;
      if (row.attendance_status === "leave" && row.leave_unit === "day") summary.leave_days += Number(row.leave_quantity || 0);
      summary.hours += Number(row.hours_worked); summary.scheduled += Number(row.scheduled_hours); summary.overtime += Number(row.overtime_hours);
      grouped.set(row.member_id, summary);
    }
    return [...grouped.values()].sort((a, b) => a.name.localeCompare(b.name, "th"));
  }, [workReport]);
  const monthlyRows = (workReport?.daily || []).filter((row) => row.member_id === reportMemberId);
  const daysInReportMonth = new Date(Date.UTC(Number(reportMonth.slice(0, 4)), Number(reportMonth.slice(5, 7)), 0)).getUTCDate();
  const reportWorkDays = monthlyRows.filter((row) => Boolean(row.check_in)).length;
  const reportAbsentDays = monthlyRows.filter((row) => row.attendance_status === "absent").length;
  const reportLeaveDays = monthlyRows.filter((row) => row.attendance_status === "leave" && row.leave_unit === "day").reduce((sum, row) => sum + Number(row.leave_quantity || 0), 0);
  const reportLeaveHours = monthlyRows.filter((row) => row.attendance_status === "leave" && row.leave_unit === "hour").reduce((sum, row) => sum + Number(row.leave_quantity || 0), 0);
  const reportUnrecordedDays = monthlyRows.filter((row) => row.attendance_status === "not_recorded" || (row.attendance_status === "present" && !row.check_in)).length;
  const reportOffDays = Math.max(0, daysInReportMonth - monthlyRows.length);
  const reportOvertime = monthlyRows.reduce((sum, row) => sum + Number(row.overtime_hours), 0);
  const reportRegularHours = monthlyRows.reduce((sum, row) => sum + Math.max(0, Number(row.hours_worked) - Number(row.overtime_hours)), 0);
  const reportTotalHours = reportRegularHours + reportOvertime;
  const leaveDayCount = leaveStartDate && leaveEndDate && leaveEndDate >= leaveStartDate
    ? Math.floor((Date.parse(`${leaveEndDate}T00:00:00Z`) - Date.parse(`${leaveStartDate}T00:00:00Z`)) / 86_400_000) + 1
    : 0;
  const leaveQuantityValue = Number(leaveQuantity);
  const leaveAmountValid = Number.isFinite(leaveQuantityValue) && leaveQuantityValue > 0 && Number.isInteger(leaveQuantityValue * 2)
    && (leaveUnit === "day" ? leaveQuantityValue <= leaveDayCount : leaveStartDate === leaveEndDate && leaveQuantityValue <= 24);
  useEffect(() => {
    if (!leaveQuantityTouched && leaveUnit === "day") setLeaveQuantity(String(leaveDayCount || ""));
  }, [leaveDayCount, leaveQuantityTouched, leaveUnit]);
  const reportEmployeeName = data?.employees.find((employee) => employee.member_id === reportMemberId)?.display_name || data?.employees.find((employee) => employee.member_id === reportMemberId)?.email || "พนักงาน";
  const selectedEmployee = employeeById.get(memberId);
  const selectedAttendance = data?.attendance.find((item) => item.member_id === memberId && item.work_date === workDate);
  const selectedHours = selectedAttendance?.check_in && selectedAttendance.check_out
    ? Math.max(0, (new Date(selectedAttendance.check_out).getTime() - new Date(selectedAttendance.check_in).getTime()) / 3_600_000)
    : 0;
  const selectedWorkDays = (data?.attendance || []).filter((row) => row.member_id === memberId && row.work_date.slice(0, 7) === workDate.slice(0, 7) && row.work_date <= workDate && row.check_in).length;
  const activeEmployees = (data?.employees || []).filter((employee) => employee.role !== "owner" && employee.employment_status === "active");
  const dashboardDate = data?.today || today();
  const attendanceToday = (data?.attendance || []).filter((row) => row.work_date === dashboardDate && activeEmployees.some((employee) => employee.member_id === row.member_id));
  const shiftsToday = new Set((data?.shifts || []).filter((shift) => shift.shift_date === dashboardDate).map((shift) => shift.member_id));
  const attendanceByMember = new Map(attendanceToday.map((row) => [row.member_id, row]));
  const presentToday = attendanceToday.filter((row) => row.check_in !== null).length;
  const absentToday = attendanceToday.filter((row) => row.attendance_status === "absent").length;
  const leaveToday = new Set(attendanceToday.filter((row) => row.attendance_status === "leave").map((row) => row.member_id));
  const dayOffOrLeaveToday = activeEmployees.filter((employee) => leaveToday.has(employee.member_id) || (!shiftsToday.has(employee.member_id) && !attendanceByMember.has(employee.member_id))).length;
  const notCheckedInToday = Math.max(0, activeEmployees.length - presentToday - dayOffOrLeaveToday);
  const overtimeThisMonth = (workReport?.daily || []).reduce((sum, row) => sum + Number(row.overtime_hours), 0);
  const monthLabel = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${reportMonth.slice(0, 7)}-01T00:00:00Z`));
  const activeSection = routeSection || "employee-profile";
  const isSection = (...sections: string[]) => sections.includes(activeSection);
  return <main className="min-h-full bg-slate-50 p-4 text-[#174a34] sm:p-6"><div className="mx-auto max-w-6xl space-y-3">
    <nav aria-label="เมนูบุคลากรและเงินเดือน" style={{ backgroundColor: "transparent", color: "#174a34" }} className="personnel-tabs-frame -mx-4 -mt-6 overflow-x-auto px-4 py-1 sm:-mx-6 sm:-mt-8 sm:px-6">
      <div className="flex w-max min-w-full gap-1 lg:pr-64">
        {personnelSections.map(([section, label]) => {
          const href = `/dashboard/settings?view=personnel&section=${section}`;
          const selected = activeSection === section;
          const hovered = hoveredSection === section;
          return <a key={section} href={href} onClick={(event) => { event.preventDefault(); if (section === routeSection) return; const next = new URL(href, window.location.origin); window.history.pushState({}, "", `${next.pathname}${next.search}${next.hash}`); setRouteSection(section); }} onMouseEnter={() => setHoveredSection(section)} onMouseLeave={() => setHoveredSection(null)} onFocus={() => setHoveredSection(section)} onBlur={() => setHoveredSection(null)} aria-current={selected ? "page" : undefined} style={{ backgroundColor: hovered ? "#ecfdf5" : "#174a34", border: "2px solid #174a34", color: hovered ? "#174a34" : "#ffffff", transition: "background-color 140ms ease, color 140ms ease" }} className="rounded-none px-4 py-3 text-sm font-semibold">{label}</a>;
        })}
      </div>
    </nav>
    <section hidden={activeSection !== "overview"} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="text-lg font-semibold">ภาพรวมบุคลากร</h2><p className="mt-1 text-xs text-slate-500">ประจำเดือน{monthLabel}</p></div><span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-medium text-emerald-800">ภาพรวมวันนี้</span></header>
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <MetricCard label="พนักงานทั้งหมด" value={activeEmployees.length} color="blue" icon="people" />
        <MetricCard label="เข้างานวันนี้" value={presentToday} color="green" icon="check" />
        <MetricCard label="ขาดงานวันนี้" value={absentToday} color="amber" icon="absent" />
        <MetricCard label="ชั่วโมง OT เดือนนี้" value={money(overtimeThisMonth)} unit="ชม." color="violet" icon="clock" />
      </div>
      <div className="space-y-3 border-t border-slate-100 pt-4">
        <h3 className="text-sm font-semibold">สถานะพนักงานวันนี้</h3>
        <StatusBar label="เข้างานแล้ว" count={presentToday} total={activeEmployees.length} color="#16a34a" />
        <StatusBar label="ยังไม่เข้างาน" count={notCheckedInToday} total={activeEmployees.length} color="#d08a00" />
        <StatusBar label="วันหยุด / วันลาพัก" count={dayOffOrLeaveToday} total={activeEmployees.length} color="#3b82f6" />
      </div>
      <p className="text-[11px] text-slate-500">วันหยุดนับจากพนักงานที่ไม่มีตารางกะวันนี้ ส่วน OT รวมจากรายงานเดือนที่เลือก</p>
    </section>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    <section id="employee-profile" hidden={!isSection("employee-profile")} className="scroll-mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><header><h2 className="text-lg font-semibold">ข้อมูลพนักงาน</h2><p className="text-sm text-slate-500">รายละเอียดพนักงานแต่ละคน: รหัส ชื่อ เบอร์ติดต่อ ตำแหน่ง สาขา วันเริ่มงาน ค่าแรง วันหยุด และสถานะ</p></header>
      {!data ? <p className="text-sm text-slate-500">กำลังโหลดข้อมูลพนักงาน…</p> : data.employees.filter((employee) => employee.role !== "owner").length === 0 ? <p className="text-sm text-slate-500">ยังไม่มีบัญชีพนักงานที่เข้าร่วมร้าน สร้างลิงก์เชิญด้านล่างเพื่อเพิ่มบัญชี</p> : <div className="space-y-3">{data.employees.filter((employee) => employee.role !== "owner").map((employee) => <EmployeeProfileForm key={employee.member_id} employee={employee} branches={data.branches} canManage={canManage} busy={busy} onSubmit={(event) => void saveProfile(event, employee)} />)}</div>}
      <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
        <h3 className="text-sm font-semibold">บัญชีผู้ใช้สำหรับเข้าสู่ระบบ</h3><p className="mt-1 text-xs text-slate-600">ส่งลิงก์ให้พนักงานสร้างบัญชีและเข้าร่วมร้าน ระบบจะแสดงบัญชีในข้อมูลพนักงานหลังเข้าร่วมแล้ว</p>
        <div className="mt-3 flex flex-wrap gap-2"><select aria-label="ตำแหน่งบัญชีพนักงาน" value={inviteRole} onChange={(event) => setInviteRole(event.target.value as "staff" | "cook" | "waiter")} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="staff">พนักงาน</option><option value="cook">ครัว</option><option value="waiter">เสิร์ฟ</option></select><button type="button" disabled={!canManage || inviteBusy} onClick={() => void createEmployeeInvite()} className="rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{inviteBusy ? "กำลังสร้าง…" : "สร้างลิงก์เชิญ"}</button>{inviteUrl && <button type="button" onClick={() => void copyEmployeeInvite()} className="rounded-lg border border-emerald-800 px-3 py-2 text-sm font-medium text-emerald-900">คัดลอกลิงก์</button>}</div>
        {inviteUrl && <p className="mt-2 break-all text-xs text-emerald-900">{inviteUrl}</p>}
      </div>
    </section>
    <section hidden={!isSection("report-summary", "overtime-calculation", "personnel-report")} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-semibold">รายงานวันและชั่วโมงทำงาน</h2><p className="text-sm text-slate-500">สรุปวันทำงาน ขาด ลา ชั่วโมงตามกะ และล่วงเวลา</p></div><div className="flex flex-wrap gap-2"><label className="grid gap-1 text-xs">เดือนรายงาน<input type="month" value={reportMonth.slice(0, 7)} onChange={(event) => setReportMonth(`${event.target.value}-01`)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><button type="button" disabled={!workReport?.daily.length || reportLoading} onClick={() => downloadWorkReport(workReport?.daily || [], reportMonth)} className="self-end rounded-lg border border-emerald-800 px-3 py-2 text-sm font-medium text-emerald-900 disabled:opacity-50">ดาวน์โหลด CSV</button></div></header>
      {reportError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{reportError}</p>}{reportLoading && <p className="text-sm text-slate-500">กำลังโหลดรายงาน…</p>}
      <div className="space-y-3 rounded-xl border border-slate-200 p-3 sm:p-4">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div><h3 className="font-semibold">สรุปเวลาทำงานรายเดือน</h3><p className="text-sm text-slate-500">{reportEmployeeName} · {new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${reportMonth.slice(0, 7)}-01T00:00:00Z`))}</p></div>
          <label className="grid gap-1 text-xs text-slate-500">พนักงาน<select value={reportMemberId} onChange={(event) => setReportMemberId(event.target.value)} className="min-w-48 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900">{data?.employees.filter((employee) => employee.role !== "owner").map((employee) => <option key={employee.member_id} value={employee.member_id}>{employee.display_name || employee.email}</option>)}</select></label>
        </header>
        <table className="w-full text-left text-sm"><thead><tr className="border-b border-slate-200"><th className="py-2 font-semibold">รายการ</th><th className="py-2 text-right font-semibold">จำนวน</th></tr></thead><tbody>
          <SummaryRow label="วันทำงานทั้งหมด" value={`${reportWorkDays} วัน`} />
          <SummaryRow label="วันหยุด" value={`${reportOffDays} วัน`} />
          <SummaryRow label="วันลาพัก" value={`${money(reportLeaveDays)} วัน`} />
          {reportLeaveHours > 0 && <SummaryRow label="ลาพักเป็นชั่วโมง" value={`${money(reportLeaveHours)} ชั่วโมง`} />}
          {reportAbsentDays > 0 && <SummaryRow label="วันขาดงาน" value={`${reportAbsentDays} วัน`} />}
          {reportUnrecordedDays > 0 && <SummaryRow label="วันที่ยังไม่ลงเวลา" value={`${reportUnrecordedDays} วัน`} />}
          <SummaryRow label="ชั่วโมงทำงานปกติ" value={`${money(reportRegularHours)} ชม.`} />
          <SummaryRow label="ชั่วโมงล่วงเวลา (OT)" value={`${money(reportOvertime)} ชม.`} />
          <tr className="border-t border-slate-200 font-semibold"><td className="py-2">ชั่วโมงรวม</td><td className="py-2 text-right">{money(reportTotalHours)} ชม.</td></tr>
        </tbody></table>
        <p className="text-xs text-slate-500">วันหยุดนับจากวันที่ไม่มีรายการลงเวลาและไม่มีกะที่บันทึกไว้</p>
      </div>
      <div hidden={activeSection === "personnel-report"} className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-2">พนักงาน</th><th className="p-2">วันทำงาน</th><th className="p-2">ขาด</th><th className="p-2">ลา</th><th className="p-2">ชั่วโมงตามกะ</th><th className="p-2">ชั่วโมงจริง</th><th className="p-2">ล่วงเวลา</th></tr></thead><tbody>{reportSummary.map((row) => <tr key={row.member_id} className="border-b"><td className="p-2">{row.name}</td><td className="p-2">{row.work_days}</td><td className="p-2">{row.absent_days}</td><td className="p-2">{row.leave_days}</td><td className="p-2">{money(row.scheduled)}</td><td className="p-2">{money(row.hours)}</td><td className="p-2">{money(row.overtime)}</td></tr>)}</tbody></table></div>
      <div hidden={!isSection("personnel-report")} className="overflow-x-auto border-t pt-3"><h3 className="mb-2 text-sm font-semibold">รายละเอียดรายวัน</h3><table className="w-full min-w-[900px] text-left text-xs"><thead><tr className="border-b text-slate-500"><th className="p-2">วันที่</th><th className="p-2">พนักงาน</th><th className="p-2">สถานะ</th><th className="p-2">ข้อความเพิ่มเติม</th><th className="p-2">เข้า</th><th className="p-2">ออก</th><th className="p-2">ชั่วโมงจริง</th><th className="p-2">ตามกะ</th><th className="p-2">ล่วงเวลา</th></tr></thead><tbody>{(workReport?.daily || []).map((row) => <tr key={`${row.member_id}-${row.work_date}`} className="border-b"><td className="p-2">{row.work_date}</td><td className="p-2">{row.employee_name}</td><td className="p-2">{row.attendance_status === "leave" ? leaveTypeLabel(row.leave_type) : attendanceLabel(row.attendance_status)}</td><td className="p-2">{row.note}</td><td className="p-2">{clockTime(row.check_in)}</td><td className="p-2">{clockTime(row.check_out)}</td><td className="p-2">{money(row.hours_worked)}</td><td className="p-2">{money(row.scheduled_hours)}</td><td className="p-2">{money(row.overtime_hours)}</td></tr>)}</tbody></table>{!reportLoading && !workReport?.daily.length && <p className="p-3 text-xs text-slate-500">ไม่มีรายการในเดือนนี้</p>}</div>
    </section>
    <section hidden={!isSection("attendance-record", "shift-schedule")} style={{ display: isSection("attendance-record", "shift-schedule") ? "grid" : "none" }} className="grid gap-5 xl:grid-cols-2">
      <article hidden={!isSection("attendance-record")} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div><h2 className="text-lg font-semibold">บันทึกเวลาทำงานพนักงาน</h2><p className="text-sm text-slate-500">ลงเวลาเข้า–ออกและดูสรุปชั่วโมงทำงาน</p></div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-xs text-slate-500">เลือกพนักงาน<select value={memberId} onChange={(event) => setMemberId(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900">{data?.employees.filter((e) => e.role !== "owner").map((e) => <option key={e.member_id} value={e.member_id}>{e.display_name || e.email}</option>)}</select></label>
          <label className="grid gap-1 text-xs text-slate-500">วันที่ทำงาน<input type="date" value={workDate} onChange={(event) => setWorkDate(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900" /></label>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-b border-slate-100 pb-4 sm:px-1">
          <Info label="ชื่อพนักงาน" value={selectedEmployee?.display_name || selectedEmployee?.email || "—"} />
          <Info label="ตำแหน่ง" value={selectedEmployee?.position || "ยังไม่ระบุตำแหน่ง"} />
          <Info label="วันที่ทำงาน" value={dateLabel(workDate)} />
          <Info label="เวลาเข้างาน" value={clockTime(selectedAttendance?.check_in || null)} />
          <Info label="เวลาออกงาน" value={clockTime(selectedAttendance?.check_out || null)} />
          <Info label="เวลาพัก" value="ไม่ได้บันทึก" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-emerald-50 p-2"><span className="block text-xs text-emerald-800">ชั่วโมงทำงาน</span><strong className="mt-1 block text-xl font-semibold text-emerald-700">{durationLabel(selectedHours)}</strong></div>
          <div className="rounded-lg bg-blue-50 p-2"><span className="block text-xs text-blue-800">จำนวนวันทำงาน</span><strong className="mt-1 block text-xl font-semibold text-blue-600">{selectedWorkDays} วัน</strong></div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-medium text-emerald-800">คำนวณชั่วโมงจากเวลาเข้า–ออกอัตโนมัติ</span>
          <div className="flex flex-wrap gap-2">{([["check_in", "เข้างาน"], ["check_out", "ออกงาน"], ["absent", "ขาดงาน"]] as const).map(([action, label]) => <button key={action} type="button" disabled={!canManage || busy || !memberId} onClick={() => void attendance(action)} className="rounded-lg border border-emerald-800 px-3 py-2 text-sm font-medium text-emerald-900 disabled:opacity-50">{label}</button>)}</div>
        </div>
        <div className="border-t border-slate-100 pt-2"><h3 className="mb-1 text-xs font-semibold text-slate-600">ประวัติล่าสุด</h3><HistoryRows rows={(data?.attendance || []).slice(0, 8).map((item) => <li key={item.id} className="flex justify-between gap-2 border-t py-2 text-xs"><span>{dateLabel(item.work_date)} · {item.employee_name}</span><span>{item.attendance_status === "absent" ? "ขาด" : item.attendance_status === "leave" ? `${leaveTypeLabel(item.leave_type)}${item.note ? ` · ${item.note}` : ""}` : `${clockTime(item.check_in)} / ${clockTime(item.check_out)}`}</span></li>)} /></div>
      </article>
      <article hidden={!isSection("shift-schedule")} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div><h2 className="text-lg font-semibold">จัดการกะการทำงาน</h2><p className="text-sm text-slate-500">เพิ่มตารางกะและดูแผนงานที่บันทึกไว้</p></div><form onSubmit={(event) => void addShift(event)} className="grid gap-2 sm:grid-cols-2"><label className="grid gap-1 text-xs">พนักงาน<select name="member_id" required className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{data?.employees.filter((e) => e.role !== "owner" && e.employment_status === "active").map((e) => <option key={e.member_id} value={e.member_id}>{e.display_name || e.email}</option>)}</select></label><label className="grid gap-1 text-xs">วันที่<input name="shift_date" type="date" required value={shiftDate} onChange={(event) => setShiftDate(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><label className="grid gap-1 text-xs">เริ่ม<input name="start_time" type="time" required value={shiftStart} onChange={(event) => setShiftStart(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><label className="grid gap-1 text-xs">เลิก<input name="end_time" type="time" required value={shiftEnd} onChange={(event) => setShiftEnd(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><button disabled={!canManage || busy} className="rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">เพิ่มกะ</button></form><HistoryRows rows={(data?.shifts || []).slice(0, 8).map((item) => <li key={item.id} className="flex items-center justify-between gap-2 border-t py-2 text-xs"><span>{item.shift_date} · {item.employee_name} · {item.start_time.slice(0, 5)}–{item.end_time.slice(0, 5)}</span>{canManage && <button type="button" onClick={() => void mutate(`/shifts/${item.id}`, "DELETE")} className="text-red-700">ลบ</button>}</li>)} /></article>
    </section>
    <section hidden={!isSection("leave-days")} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <header><h2 className="text-lg font-semibold">บันทึกวันลาพัก</h2><p className="text-sm text-slate-500">เลือกพนักงาน วันที่ ประเภทวันลาพัก และเพิ่มข้อความประกอบได้</p></header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="grid gap-1 text-xs text-slate-600">พนักงาน<select value={memberId} onChange={(event) => setMemberId(event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">{data?.employees.filter((employee) => employee.role !== "owner").map((employee) => <option key={employee.member_id} value={employee.member_id}>{employee.display_name || employee.email}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-slate-600">ลาตั้งแต่วันที่<input type="date" value={leaveStartDate} onChange={(event) => { setLeaveStartDate(event.target.value); setLeaveQuantityTouched(false); }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" /></label>
        <label className="grid gap-1 text-xs text-slate-600">ถึงวันที่<input type="date" min={leaveStartDate} value={leaveEndDate} onChange={(event) => { setLeaveEndDate(event.target.value); setLeaveQuantityTouched(false); }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" /></label>
        <label className="grid gap-1 text-xs text-slate-600">หน่วยที่ลา<select value={leaveUnit} onChange={(event) => { const unit = event.target.value as "day" | "hour"; setLeaveUnit(unit); setLeaveQuantity(unit === "day" ? String(leaveDayCount || "") : ""); setLeaveQuantityTouched(false); }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"><option value="day">วัน</option><option value="hour">ชั่วโมง</option></select></label>
        <label className="grid gap-1 text-xs text-slate-600">จำนวนวัน หรือ ชั่วโมง<input type="number" min="0.5" max={leaveUnit === "day" ? leaveDayCount : 24} step="0.5" value={leaveQuantity} onChange={(event) => { setLeaveQuantity(event.target.value); setLeaveQuantityTouched(true); }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" />{leaveUnit === "hour" && leaveStartDate !== leaveEndDate && <span className="text-amber-700">การลาเป็นชั่วโมงเลือกได้ครั้งละ 1 วัน</span>}</label>
        <label className="grid gap-1 text-xs text-slate-600">ประเภทวันลาพัก<select value={leaveType} onChange={(event) => setLeaveType(event.target.value as (typeof leaveTypes)[number][0])} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">{leaveTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-slate-600 sm:col-span-2 lg:col-span-3">ข้อความเพิ่มเติม<textarea value={leaveNote} onChange={(event) => setLeaveNote(event.target.value)} maxLength={500} rows={3} placeholder="ระบุรายละเอียดเพิ่มเติม (ถ้ามี)" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" /></label>
      </div>
      <div className="flex justify-end"><button type="button" disabled={!canManage || busy || !memberId || leaveDayCount < 1 || leaveDayCount > 366 || !leaveAmountValid} onClick={() => void attendance("leave")} className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">บันทึกวันลาพัก {leaveAmountValid ? `${money(leaveQuantityValue)} ${leaveUnit === "day" ? "วัน" : "ชั่วโมง"}` : ""}</button></div>
      <div className="border-t border-slate-100 pt-2"><h3 className="mb-1 text-xs font-semibold text-slate-600">ประวัติวันลาพักล่าสุด</h3><HistoryRows rows={(data?.attendance || []).filter((item) => item.attendance_status === "leave").slice(0, 8).map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-2 border-t py-2 text-xs"><span>{dateLabel(item.work_date)} · {item.employee_name} · {leaveTypeLabel(item.leave_type)} · {compactDecimal(item.leave_quantity || "1")} {item.leave_unit === "hour" ? "ชั่วโมง" : "วัน"}</span><span>{item.note}</span></li>)} /></div>
    </section>    <section hidden={!isSection("salary-calculation", "payroll-payment")} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><header hidden={activeSection !== "salary-calculation"}><h2 className="text-lg font-semibold">เงินเดือน วันขาด และเงินพิเศษ</h2><p className="text-sm text-slate-500">หักวันขาดตามเงินเดือนฐาน ÷ 30 วัน และรวมเงินพิเศษ/รายการหักที่บันทึกไว้</p></header><div hidden={activeSection !== "salary-calculation"} style={{ display: activeSection === "salary-calculation" ? "grid" : "none" }} className="grid gap-3 sm:grid-cols-3"><label className="grid gap-1 text-xs">รอบเดือน<input type="month" value={payMonth.slice(0, 7)} onChange={(event) => setPayMonth(`${event.target.value}-01`)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><form onSubmit={(event) => void addAdjustment(event)} className="contents"><label className="grid gap-1 text-xs">รายการ<select value={adjustType} onChange={(event) => setAdjustType(event.target.value as "bonus" | "deduction")} className="rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="bonus">เงินพิเศษ / โบนัส</option><option value="deduction">หักอื่น ๆ</option></select></label><div className="grid gap-2 sm:grid-cols-2"><label className="grid gap-1 text-xs">จำนวน<input type="number" min="0.01" step="0.01" required value={adjustAmount} onChange={(event) => setAdjustAmount(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><label className="grid gap-1 text-xs">เหตุผล<input required value={adjustNote} onChange={(event) => setAdjustNote(event.target.value)} maxLength={500} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label></div><button disabled={!canManage || busy || !memberId} className="rounded-lg border border-emerald-800 px-3 py-2 text-sm font-semibold text-emerald-900 sm:col-span-3">เพิ่มรายการให้ {employeeById.get(memberId)?.display_name || employeeById.get(memberId)?.email || "พนักงาน"}</button></form></div>
      <div hidden={activeSection !== "salary-calculation"} className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-2">พนักงาน</th><th className="p-2">ฐาน</th><th className="p-2">วันขาด</th><th className="p-2">หักขาด</th><th className="p-2">พิเศษ</th><th className="p-2">หักอื่น</th><th className="p-2">สุทธิ</th></tr></thead><tbody>{preview.map((row) => <tr key={row.employee.member_id} className="border-b"><td className="p-2">{row.employee.display_name || row.employee.email}</td><td className="p-2">{money(row.employee.monthly_salary)}</td><td className="p-2">{row.absentDays}</td><td className="p-2">{money(row.absenceDeduction)}</td><td className="p-2">{money(row.bonus)}</td><td className="p-2">{money(row.deductions)}</td><td className="p-2 font-semibold">{money(row.net)}</td></tr>)}</tbody></table></div><div hidden={activeSection !== "salary-calculation"} className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold">ยอดจ่ายรวม {money(preview.reduce((sum, row) => sum + row.net, 0))}</span><button type="button" disabled={!canManage || busy || preview.length === 0} onClick={() => void runPayroll()} className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">บันทึกสรุปเงินเดือน</button></div>
      {monthAdjustments.length > 0 && <ul hidden={activeSection !== "salary-calculation"} className="space-y-1 text-xs text-slate-600">{monthAdjustments.map((item) => <li key={item.id}>{item.employee_name} · {item.adjustment_type === "bonus" ? "เงินพิเศษ" : "หัก"} {money(item.amount)} · {item.note}</li>)}</ul>}
      <div hidden={activeSection !== "payroll-payment"} className="border-t pt-3"><h3 className="text-sm font-semibold">ประวัติเงินเดือนที่บันทึก</h3><HistoryRows rows={(data?.payroll || []).map((item) => <li key={item.id} className="flex justify-between gap-2 border-t py-2 text-xs"><span>{item.pay_month.slice(0, 7)} · {new Date(item.created_at).toLocaleDateString("th-TH")}</span><strong>{money(item.total_amount)}</strong></li>)} /></div>
    </section>
  </div></main>;
}

function EmployeeProfileForm({ employee, branches, canManage, busy, onSubmit }: { employee: Employee; branches: Data["branches"]; canManage: boolean; busy: boolean; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const [photoData, setPhotoData] = useState(employee.photo_data || "");
  const [photoError, setPhotoError] = useState("");
  const [payBasis, setPayBasis] = useState(employee.pay_basis);
  const initialStartingSalary = (employee.starting_salary || "0").replace(/\.0+$/, "");
  const [startingSalary, setStartingSalary] = useState(() => formatGroupedNumber(initialStartingSalary));
  const weekdays = ["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"];
  function loadPhoto(file?: File) {
    setPhotoError("");
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 500_000) { setPhotoError("เลือกรูป PNG, JPG หรือ WebP ขนาดไม่เกิน 500 KB"); return; }
    const reader = new FileReader();
    reader.onload = () => setPhotoData(String(reader.result || ""));
    reader.onerror = () => setPhotoError("อ่านรูปไม่สำเร็จ กรุณาลองอีกครั้ง");
    reader.readAsDataURL(file);
  }
  return <form onSubmit={onSubmit} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-4">
    <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-4">
      <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-emerald-100 text-lg font-semibold text-emerald-800">{photoData ? <img src={photoData} alt={`รูปพนักงาน ${employee.display_name || ""}`} className="h-full w-full object-cover" /> : (employee.display_name || employee.email).slice(0, 1).toUpperCase()}</div>
      <div className="flex flex-wrap items-center gap-2"><label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium">เพิ่มรูปพนักงาน<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => loadPhoto(event.currentTarget.files?.[0])} className="sr-only" /></label>{photoData && <button type="button" onClick={() => setPhotoData("")} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">ลบรูป</button>}<span className="text-xs text-slate-500">บัญชีเข้าสู่ระบบ: {employee.email}</span></div>
    </div>
    {photoError && <p role="alert" className="text-xs text-red-700 sm:col-span-2 lg:col-span-4">{photoError}</p>}
    <input type="hidden" name="photo_data" value={photoData} />
    <label className="grid gap-1 text-xs">รหัสพนักงาน<input name="employee_code" value={employee.employee_code} readOnly className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm" /></label>
    <label className="grid gap-1 text-xs">ชื่อ–นามสกุล<input name="display_name" defaultValue={employee.display_name || ""} required maxLength={150} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <label className="grid gap-1 text-xs">เบอร์โทรศัพท์<input name="contact_phone" type="tel" defaultValue={employee.contact_phone} maxLength={40} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <label className="grid gap-1 text-xs">ตำแหน่ง<input name="position" defaultValue={employee.position} maxLength={100} placeholder="ผู้จัดการ / แคชเชียร์ / ครัว" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <label className="grid gap-1 text-xs">สาขาที่ทำงาน<select name="branch_id" defaultValue={employee.branch_id || branches[0]?.id || ""} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
    <label className="grid gap-1 text-xs">วันที่เริ่มงาน<input name="started_on" type="date" defaultValue={employee.started_on || ""} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <label className="grid gap-1 text-xs">ประเภทค่าแรง<select name="pay_basis" value={payBasis} onChange={(event) => setPayBasis(event.target.value as Employee["pay_basis"])} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="daily">รายวัน</option><option value="hourly">รายชั่วโมง</option><option value="monthly">รายเดือน</option></select></label>
    <label className="grid gap-1 text-xs">{payBasis === "daily" ? "ค่าแรงต่อวัน" : payBasis === "hourly" ? "ค่าแรงต่อชั่วโมง" : "เงินเดือน"}<input name="pay_rate" type="number" min="0" step="0.01" defaultValue={compactDecimal(employee.pay_rate)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <label className="grid gap-1 text-xs">เงินเดือนเริ่มต้น<input name="starting_salary" type="text" inputMode="decimal" value={startingSalary} onChange={(event) => setStartingSalary(formatGroupedNumber(event.target.value))} maxLength={15} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <label className="grid gap-1 text-xs">วันหยุดประจำสัปดาห์<select name="weekly_holiday" defaultValue={employee.weekly_holiday == null ? "" : String(employee.weekly_holiday)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="">ยังไม่กำหนด</option>{weekdays.map((day, index) => <option key={day} value={index}>{day}</option>)}</select></label>
    <label className="grid gap-1 text-xs">สถานะ<select name="employment_status" defaultValue={employee.employment_status} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="active">ทำงาน</option><option value="suspended">พักงาน</option><option value="resigned">ลาออก</option></select></label>
    <label className="grid gap-1 text-xs">ตัวคูณ OT<input name="overtime_multiplier" type="number" min="1" max="5" step="0.1" defaultValue={compactDecimal(employee.overtime_multiplier)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <div className="border-t border-slate-200 pt-3 sm:col-span-2 lg:col-span-4"><h3 className="text-sm font-semibold text-[#174a34]">ที่อยู่ปัจจุบันและผู้ติดต่อฉุกเฉิน</h3><p className="mt-1 text-xs text-slate-500">กรอกข้อมูลบ้าน เมือง แขวง/จังหวัด และบุคคลที่ติดต่อได้</p></div>
    <label className="grid gap-1 text-xs">บ้าน/ที่อยู่ปัจจุบัน<input name="current_address" defaultValue={employee.current_address} maxLength={300} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <label className="grid gap-1 text-xs">เมือง/อำเภอ<input name="current_district" defaultValue={employee.current_district} maxLength={100} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <label className="grid gap-1 text-xs">แขวง/จังหวัด<input name="current_province" defaultValue={employee.current_province} maxLength={100} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <label className="grid gap-1 text-xs">ชื่อผู้ติดต่อฉุกเฉิน (พ่อแม่/พี่น้อง)<input name="emergency_contact_name" defaultValue={employee.emergency_contact_name} maxLength={150} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <label className="grid gap-1 text-xs">เบอร์ผู้ติดต่อฉุกเฉิน<input name="emergency_contact_phone" type="tel" defaultValue={employee.emergency_contact_phone} maxLength={40} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
    <p className="self-end text-xs text-slate-500 lg:col-span-2">บัญชีเข้าสู่ระบบใช้ข้อมูลบัญชีของพนักงาน · OT คำนวณจากกะและตัวคูณที่กำหนด</p>
    <button disabled={!canManage || busy || !!photoError} className="self-end rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">บันทึกข้อมูลพนักงาน</button>
  </form>;
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><span className="block text-xs text-slate-500">{label}</span><strong className="mt-1 block text-sm font-semibold text-slate-900">{value}</strong></div>;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return <tr className="border-b border-slate-100 last:border-0"><td className="py-2">{label}</td><td className="py-2 text-right">{value}</td></tr>;
}

function MetricCard({ label, value, unit, color, icon }: { label: string; value: string | number; unit?: string; color: "blue" | "green" | "amber" | "violet"; icon: "people" | "check" | "absent" | "clock" }) {
  const palette = {
    blue: { card: "bg-blue-50", icon: "text-blue-600", value: "text-blue-600" },
    green: { card: "bg-emerald-50", icon: "text-emerald-600", value: "text-emerald-600" },
    amber: { card: "bg-amber-50", icon: "text-amber-600", value: "text-amber-600" },
    violet: { card: "bg-violet-50", icon: "text-violet-600", value: "text-violet-600" },
  }[color];
  const paths = {
    people: "M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20m6-8a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm5-7.5a4 4 0 0 1 0 7.8m2 3.2a3.5 3.5 0 0 1 3 3.5V20",
    check: "M20 6 9 17l-5-5m16 0a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
    absent: "M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    clock: "M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  }[icon];
  return <div className={`min-h-[94px] rounded-lg p-3 ${palette.card}`}>
    <svg className={`mb-1 h-4 w-4 ${palette.icon}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths} /></svg>
    <strong className={`block text-2xl font-semibold leading-tight ${palette.value}`}>{value}{unit && <span className="ml-1 text-sm font-medium">{unit}</span>}</strong>
    <span className="mt-2 block text-xs text-slate-600">{label}</span>
  </div>;
}

function StatusBar({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const width = total ? Math.min(100, Math.round(count / total * 100)) : 0;
  return <div className="space-y-1.5">
    <div className="flex justify-between gap-3 text-xs"><span>{label}</span><strong className="text-slate-800">{count} คน</strong></div>
    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full transition-all" style={{ width: `${width}%`, backgroundColor: color }} /></div>
  </div>;
}

function HistoryRows({ rows }: { rows: ReactNode[] }) { return rows.length ? <ul className="max-h-52 space-y-0 overflow-y-auto">{rows}</ul> : <p className="text-xs text-slate-500">ยังไม่มีประวัติ</p>; }

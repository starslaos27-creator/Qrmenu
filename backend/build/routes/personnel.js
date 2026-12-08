import { requireRestaurantAccess } from "../security/authorization.js";
const uuid = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const date = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
const month = (value) => date(value) && String(value).endsWith("-01");
const money = (value) => Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 9999999999;
const time = (value) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
async function access(app, request, reply, env, write = false) {
    if (!uuid(request.params.restaurantId)) {
        reply.code(400).send({ ok: false, error: "INVALID_ID" });
        return null;
    }
    const result = await requireRestaurantAccess(request, reply, env, request.params.restaurantId);
    if (!result)
        return null;
    const permission = result.pagePermissions?.personnel;
    if (result.role !== "owner" && !(write ? permission === true || permission === "admin" : permission === true || permission === "admin" || permission === "view")) {
        reply.code(403).send({ ok: false, error: "FORBIDDEN" });
        return null;
    }
    return result;
}
export async function registerPersonnelRoutes(app, env) {
    const base = "/api/restaurants/:restaurantId/personnel";
    app.get(base, async (request, reply) => {
        const a = await access(app, request, reply, env);
        if (!a)
            return;
        const r = a.restaurantId;
        const [employees, shifts, attendance, adjustments, payroll, branches] = await Promise.all([
            app.db.query(`select m.id member_id,m.user_id,m.role,m.invited_email,m.created_at,u.email,u.phone,
        coalesce(p.employee_code,'EMP'||lpad(row_number() over (partition by m.restaurant_id order by (m.role='owner'),m.created_at,m.id)::text,3,'0')) employee_code,
        coalesce(p.position,'') position,coalesce(p.contact_phone,u.phone,m.phone,'') contact_phone,
        coalesce(p.current_address,'') current_address,coalesce(p.current_district,'') current_district,
        coalesce(p.current_province,'') current_province,coalesce(p.emergency_contact_name,'') emergency_contact_name,
        coalesce(p.emergency_contact_phone,'') emergency_contact_phone,coalesce(p.starting_salary,0)::text starting_salary,
        coalesce(p.employment_status,'active') employment_status,p.started_on::text,
        coalesce(p.branch_id,m.restaurant_id) branch_id,br.name branch_name,
        coalesce(p.pay_rate,case when p.pay_basis='hourly' then p.hourly_rate else p.monthly_salary end,0)::text pay_rate,
        coalesce(p.pay_rate,case when p.pay_basis='hourly' then p.hourly_rate else p.monthly_salary end,0)::text monthly_salary,coalesce(p.pay_basis,'monthly') pay_basis,
        coalesce(p.hourly_rate,0)::text hourly_rate,coalesce(p.overtime_multiplier,1)::text overtime_multiplier,
        p.weekly_holiday,p.photo_data,coalesce(u.display_name,'') display_name
        from restaurant_members m join app_users u on u.id=m.user_id left join personnel_profiles p on p.restaurant_id=m.restaurant_id and p.member_id=m.id
        left join restaurants br on br.id=coalesce(p.branch_id,m.restaurant_id)
        where m.restaurant_id=$1 order by m.role='owner' desc,coalesce(u.display_name,u.email)`, [r]),
            app.db.query(`select s.id,s.member_id,s.shift_date::text,s.start_time::text,s.end_time::text,s.note,coalesce(u.display_name,u.email) employee_name
        from personnel_shifts s join restaurant_members m on m.id=s.member_id join app_users u on u.id=m.user_id
        where s.restaurant_id=$1 and s.shift_date >= current_date - interval '24 months' order by s.shift_date desc,s.start_time`, [r]),
            app.db.query(`select a.id,a.member_id,a.work_date::text,a.check_in,a.check_out,a.attendance_status,a.leave_type,a.leave_quantity::text,a.leave_unit,a.note,coalesce(u.display_name,u.email) employee_name
        from personnel_attendance a join restaurant_members m on m.id=a.member_id join app_users u on u.id=m.user_id
        where a.restaurant_id=$1 and a.work_date >= current_date - interval '24 months' order by a.work_date desc,a.created_at desc`, [r]),
            app.db.query(`select a.id,a.member_id,a.pay_month::text,a.adjustment_type,a.amount::text,a.note,coalesce(u.display_name,u.email) employee_name
        from personnel_adjustments a join restaurant_members m on m.id=a.member_id join app_users u on u.id=m.user_id
        where a.restaurant_id=$1 and a.pay_month >= date_trunc('month',current_date)::date - interval '5 months' order by a.pay_month desc,a.created_at desc`, [r]),
            app.db.query(`select id,pay_month::text,total_amount::text,detail,created_at from personnel_payroll_runs where restaurant_id=$1 order by pay_month desc limit 24`, [r]),
            app.db.query(`select r.id,r.name from restaurants r
        where r.id=$1 or exists(select 1 from restaurant_members m where m.restaurant_id=r.id and m.user_id=$2 and m.role='owner')
        order by r.name`, [r, a.user.id]),
        ]);
        return { ok: true, employees: employees.rows, shifts: shifts.rows, attendance: attendance.rows, adjustments: adjustments.rows, payroll: payroll.rows, branches: branches.rows, today: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()) };
    });
    app.get(`${base}/reports`, async (request, reply) => {
        const a = await access(app, request, reply, env);
        if (!a)
            return;
        const from = request.query?.from, to = request.query?.to;
        if (!date(from) || !date(to) || from > to || (Date.parse(to) - Date.parse(from)) / 86400000 > 366)
            return reply.code(400).send({ ok: false, error: "INVALID_DATE_RANGE" });
        const result = await app.db.query(`with day_keys as (
        select member_id,work_date from personnel_attendance where restaurant_id=$1 and work_date between $2::date and $3::date
        union select member_id,shift_date from personnel_shifts where restaurant_id=$1 and shift_date between $2::date and $3::date
      )
      select m.id member_id,coalesce(u.display_name,u.email) employee_name,k.work_date::text work_date,
        coalesce(a.attendance_status,'not_recorded') attendance_status,a.leave_type,coalesce(a.leave_quantity,0)::text leave_quantity,coalesce(a.leave_unit,'day') leave_unit,coalesce(a.note,'') note,a.check_in,a.check_out,
        coalesce(extract(epoch from (a.check_out-a.check_in))/3600,0)::numeric(12,2)::text hours_worked,
        coalesce(s.scheduled_hours,0)::numeric(12,2)::text scheduled_hours,
        (case when coalesce(s.scheduled_hours,0)>0 then greatest(coalesce(extract(epoch from (a.check_out-a.check_in))/3600,0)-s.scheduled_hours,0) else 0 end)::numeric(12,2)::text overtime_hours
      from day_keys k join restaurant_members m on m.id=k.member_id and m.restaurant_id=$1 and m.role<>'owner'
      join app_users u on u.id=m.user_id
      left join personnel_attendance a on a.restaurant_id=$1 and a.member_id=k.member_id and a.work_date=k.work_date
      left join lateral (select sum(case when sh.end_time>sh.start_time then extract(epoch from(sh.end_time-sh.start_time))/3600 else extract(epoch from(sh.end_time-sh.start_time))/3600+24 end) scheduled_hours
        from personnel_shifts sh where sh.restaurant_id=$1 and sh.member_id=k.member_id and sh.shift_date=k.work_date) s on true
      order by k.work_date desc,employee_name`, [a.restaurantId, from, to]);
        return { ok: true, from, to, daily: result.rows };
    });
    app.put(`${base}/employees/:memberId`, async (request, reply) => {
        const a = await access(app, request, reply, env, true);
        if (!a)
            return;
        const b = request.body || {};
        if (!uuid(request.params.memberId) || typeof b.display_name !== "string" || !b.display_name.trim() || b.display_name.length > 150 || typeof b.position !== "string" || b.position.length > 100 || typeof b.contact_phone !== "string" || b.contact_phone.length > 40 || typeof b.current_address !== "string" || b.current_address.length > 300 || typeof b.current_district !== "string" || b.current_district.length > 100 || typeof b.current_province !== "string" || b.current_province.length > 100 || typeof b.emergency_contact_name !== "string" || b.emergency_contact_name.length > 150 || typeof b.emergency_contact_phone !== "string" || b.emergency_contact_phone.length > 40 || !money(b.starting_salary) || typeof b.employee_code !== "string" || !/^EMP\d{3,}$/.test(b.employee_code) || !["active", "suspended", "resigned"].includes(b.employment_status) || (b.started_on && !date(b.started_on)) || !["daily", "hourly", "monthly"].includes(b.pay_basis) || !money(b.pay_rate) || (b.weekly_holiday != null && (!Number.isInteger(b.weekly_holiday) || b.weekly_holiday < 0 || b.weekly_holiday > 6)) || (b.branch_id != null && !uuid(b.branch_id)) || typeof b.photo_data !== "string" || b.photo_data.length > 700000 || (b.photo_data && !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.photo_data)) || !Number.isFinite(Number(b.overtime_multiplier)) || Number(b.overtime_multiplier) < 1 || Number(b.overtime_multiplier) > 5)
            return reply.code(400).send({ ok: false, error: "INVALID_BODY" });
        const member = await app.db.query("select id from restaurant_members where id=$1 and restaurant_id=$2", [request.params.memberId, a.restaurantId]);
        if (!member.rows[0])
            return reply.code(404).send({ ok: false, error: "NOT_FOUND" });
        const branchId = b.branch_id || a.restaurantId;
        const branch = await app.db.query(`select r.id from restaurants r where r.id=$1 and
      (r.id=$2 or exists(select 1 from restaurant_members bm where bm.restaurant_id=r.id and bm.user_id=$3 and bm.role='owner'))`, [branchId, a.restaurantId, a.user.id]);
        if (!branch.rows[0])
            return reply.code(400).send({ ok: false, error: "INVALID_BRANCH" });
        const payRate = Number(b.pay_rate);
        await app.db.query(`update app_users u set display_name=$3,updated_at=now()
      from restaurant_members m where m.id=$1 and m.restaurant_id=$2 and u.id=m.user_id`, [request.params.memberId, a.restaurantId, b.display_name.trim()]);
        await app.db.query(`insert into personnel_profiles(restaurant_id,member_id,employee_code,contact_phone,branch_id,position,employment_status,started_on,starting_salary,current_address,current_district,current_province,emergency_contact_name,emergency_contact_phone,pay_basis,pay_rate,monthly_salary,hourly_rate,overtime_multiplier,weekly_holiday,photo_data,updated_at)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,now())
      on conflict(restaurant_id,member_id) do update set employee_code=excluded.employee_code,contact_phone=excluded.contact_phone,branch_id=excluded.branch_id,position=excluded.position,employment_status=excluded.employment_status,started_on=excluded.started_on,starting_salary=excluded.starting_salary,current_address=excluded.current_address,current_district=excluded.current_district,current_province=excluded.current_province,emergency_contact_name=excluded.emergency_contact_name,emergency_contact_phone=excluded.emergency_contact_phone,pay_basis=excluded.pay_basis,pay_rate=excluded.pay_rate,monthly_salary=excluded.monthly_salary,hourly_rate=excluded.hourly_rate,overtime_multiplier=excluded.overtime_multiplier,weekly_holiday=excluded.weekly_holiday,photo_data=excluded.photo_data,updated_at=now()`, [a.restaurantId, request.params.memberId, b.employee_code, b.contact_phone.trim(), branchId, b.position.trim(), b.employment_status, b.started_on || null, Number(b.starting_salary), b.current_address.trim(), b.current_district.trim(), b.current_province.trim(), b.emergency_contact_name.trim(), b.emergency_contact_phone.trim(), b.pay_basis, payRate, b.pay_basis === "monthly" ? payRate : 0, b.pay_basis === "hourly" ? payRate : 0, b.overtime_multiplier, b.weekly_holiday ?? null, b.photo_data]);
        return { ok: true };
    });
    app.post(`${base}/attendance`, async (request, reply) => {
        const a = await access(app, request, reply, env, true);
        if (!a)
            return;
        const b = request.body || {};
        const fromDate = b.action === "leave" ? b.from_date : b.work_date;
        const toDate = b.action === "leave" ? b.to_date : b.work_date;
        const leaveDays = date(fromDate) && date(toDate) ? (Date.parse(`${toDate}T00:00:00Z`) - Date.parse(`${fromDate}T00:00:00Z`)) / 86400000 + 1 : 0;
        const leaveUnit = b.leave_unit;
        const leaveQuantity = Number(b.leave_quantity);
        const validLeaveQuantity = Number.isFinite(leaveQuantity) && leaveQuantity > 0 && Number.isInteger(leaveQuantity * 2)
            && (leaveUnit === "day" ? leaveQuantity <= leaveDays : leaveUnit === "hour" && leaveDays === 1 && leaveQuantity <= 24);
        if (!uuid(b.member_id) || !["check_in", "check_out", "absent", "leave"].includes(b.action) || (b.action === "leave" ? !date(fromDate) || !date(toDate) || leaveDays < 1 || leaveDays > 366 || !validLeaveQuantity : !date(b.work_date)) || (b.note != null && (typeof b.note !== "string" || b.note.length > 500)) || (b.action === "leave" && !["annual", "personal", "bereavement", "fever", "sick", "wedding", "childbirth", "spouse_birth", "parent_care", "unspecified", "emergency", "other"].includes(b.leave_type)))
            return reply.code(400).send({ ok: false, error: "INVALID_BODY" });
        const member = await app.db.query("select id from restaurant_members where id=$1 and restaurant_id=$2", [b.member_id, a.restaurantId]);
        if (!member.rows[0])
            return reply.code(404).send({ ok: false, error: "NOT_FOUND" });
        if (b.action === "check_in") {
            await app.db.query(`insert into personnel_attendance(restaurant_id,member_id,work_date,attendance_status,check_in,leave_type,leave_quantity,leave_unit,note,recorded_by)
        values($1,$2,$3,'present',now(),'',0,'day','',$4) on conflict(restaurant_id,member_id,work_date) do update set check_in=coalesce(personnel_attendance.check_in,now()),attendance_status='present',leave_type='',leave_quantity=0,leave_unit='day',note='',recorded_by=$4`, [a.restaurantId, b.member_id, b.work_date, a.user.id]);
        }
        else if (b.action === "check_out") {
            const result = await app.db.query(`update personnel_attendance set check_out=coalesce(check_out,now()),recorded_by=$4
        where restaurant_id=$1 and member_id=$2 and work_date=$3 and check_in is not null returning id`, [a.restaurantId, b.member_id, b.work_date, a.user.id]);
            if (!result.rows[0])
                return reply.code(409).send({ ok: false, error: "CHECK_IN_REQUIRED" });
        }
        else if (b.action === "leave") {
            await app.db.query(`with days as (
          select series.work_date::date work_date,row_number() over(order by series.work_date) day_index
          from generate_series($3::date,$4::date,interval '1 day') as series(work_date)
        ), entries as (
          select work_date,case when $6='hour' then $5::numeric else least(1::numeric,greatest(0::numeric,$5::numeric-(day_index-1))) end leave_quantity
          from days
        )
        insert into personnel_attendance(restaurant_id,member_id,work_date,attendance_status,leave_type,leave_quantity,leave_unit,note,recorded_by)
        select $1,$2,entries.work_date,'leave',$7,entries.leave_quantity,$6,$8,$9 from entries where entries.leave_quantity>0
        on conflict(restaurant_id,member_id,work_date) do update set attendance_status='leave',leave_type=$7,leave_quantity=excluded.leave_quantity,leave_unit=excluded.leave_unit,note=$8,check_in=null,check_out=null,recorded_by=$9`, [a.restaurantId, b.member_id, fromDate, toDate, leaveQuantity, leaveUnit, b.leave_type, b.note?.trim() || "", a.user.id]);
        }
        else {
            await app.db.query(`insert into personnel_attendance(restaurant_id,member_id,work_date,attendance_status,leave_type,leave_quantity,leave_unit,note,recorded_by)
        values($1,$2,$3,$4,$5,0,'day',$6,$7) on conflict(restaurant_id,member_id,work_date) do update set attendance_status=$4,leave_type=$5,leave_quantity=0,leave_unit='day',note=$6,check_in=null,check_out=null,recorded_by=$7`, [a.restaurantId, b.member_id, b.work_date, b.action, b.action === "leave" ? b.leave_type : "", b.note?.trim() || "", a.user.id]);
        }
        return reply.code(201).send({ ok: true });
    });
    app.post(`${base}/shifts`, async (request, reply) => {
        const a = await access(app, request, reply, env, true);
        if (!a)
            return;
        const b = request.body || {};
        if (!uuid(b.member_id) || !date(b.shift_date) || !time(b.start_time) || !time(b.end_time) || b.start_time === b.end_time || (b.note != null && (typeof b.note !== "string" || b.note.length > 500)))
            return reply.code(400).send({ ok: false, error: "INVALID_BODY" });
        const member = await app.db.query("select id from restaurant_members where id=$1 and restaurant_id=$2", [b.member_id, a.restaurantId]);
        if (!member.rows[0])
            return reply.code(404).send({ ok: false, error: "NOT_FOUND" });
        await app.db.query("insert into personnel_shifts(restaurant_id,member_id,shift_date,start_time,end_time,note,created_by) values($1,$2,$3,$4,$5,$6,$7)", [a.restaurantId, b.member_id, b.shift_date, b.start_time, b.end_time, b.note?.trim() || "", a.user.id]);
        return reply.code(201).send({ ok: true });
    });
    app.delete(`${base}/shifts/:shiftId`, async (request, reply) => {
        const a = await access(app, request, reply, env, true);
        if (!a)
            return;
        if (!uuid(request.params.shiftId))
            return reply.code(400).send({ ok: false, error: "INVALID_ID" });
        await app.db.query("delete from personnel_shifts where id=$1 and restaurant_id=$2", [request.params.shiftId, a.restaurantId]);
        return { ok: true };
    });
    app.post(`${base}/adjustments`, async (request, reply) => {
        const a = await access(app, request, reply, env, true);
        if (!a)
            return;
        const b = request.body || {};
        if (!uuid(b.member_id) || !month(b.pay_month) || !["bonus", "deduction"].includes(b.adjustment_type) || !money(b.amount) || Number(b.amount) <= 0 || typeof b.note !== "string" || !b.note.trim() || b.note.length > 500)
            return reply.code(400).send({ ok: false, error: "INVALID_BODY" });
        const member = await app.db.query("select id from restaurant_members where id=$1 and restaurant_id=$2", [b.member_id, a.restaurantId]);
        if (!member.rows[0])
            return reply.code(404).send({ ok: false, error: "NOT_FOUND" });
        await app.db.query("insert into personnel_adjustments(restaurant_id,member_id,pay_month,adjustment_type,amount,note,created_by) values($1,$2,$3,$4,$5,$6,$7)", [a.restaurantId, b.member_id, b.pay_month, b.adjustment_type, b.amount, b.note.trim(), a.user.id]);
        return reply.code(201).send({ ok: true });
    });
    app.post(`${base}/payroll`, async (request, reply) => {
        const a = await access(app, request, reply, env, true);
        if (!a)
            return;
        const payMonth = request.body?.pay_month;
        if (!month(payMonth))
            return reply.code(400).send({ ok: false, error: "INVALID_BODY" });
        const details = await app.db.query(`with day_keys as (
        select member_id,work_date from personnel_attendance where restaurant_id=$1 and work_date >= $2::date and work_date < ($2::date + interval '1 month')
        union select member_id,shift_date from personnel_shifts where restaurant_id=$1 and shift_date >= $2::date and shift_date < ($2::date + interval '1 month')
      ), daily as (
        select k.member_id,k.work_date,a.attendance_status,a.check_in,
          coalesce(extract(epoch from(a.check_out-a.check_in))/3600,0) hours,
          coalesce(s.scheduled_hours,0) scheduled_hours
        from day_keys k left join personnel_attendance a on a.restaurant_id=$1 and a.member_id=k.member_id and a.work_date=k.work_date
        left join lateral(select sum(case when sh.end_time>sh.start_time then extract(epoch from(sh.end_time-sh.start_time))/3600 else extract(epoch from(sh.end_time-sh.start_time))/3600+24 end) scheduled_hours
          from personnel_shifts sh where sh.restaurant_id=$1 and sh.member_id=k.member_id and sh.shift_date=k.work_date) s on true
      ), work_summary as (
        select member_id,count(*) filter(where check_in is not null)::int work_days,
          count(*) filter(where attendance_status='absent')::int absent_days,
          coalesce(sum(hours),0)::numeric total_hours,
          coalesce(sum(case when scheduled_hours>0 then greatest(hours-scheduled_hours,0) else 0 end),0)::numeric overtime_hours
        from daily group by member_id
      )
      select m.id member_id,coalesce(u.display_name,u.email) name,coalesce(p.pay_rate,case when p.pay_basis='hourly' then p.hourly_rate else p.monthly_salary end,0)::numeric pay_rate,
        coalesce(p.pay_basis,'monthly') pay_basis,coalesce(p.overtime_multiplier,1)::numeric overtime_multiplier,
        coalesce(w.work_days,0)::int work_days,coalesce(w.absent_days,0)::int absent_days,coalesce(w.total_hours,0)::numeric total_hours,coalesce(w.overtime_hours,0)::numeric overtime_hours,
        coalesce((select sum(adj.amount) from personnel_adjustments adj where adj.restaurant_id=m.restaurant_id and adj.member_id=m.id and adj.pay_month=$2::date and adj.adjustment_type='bonus'),0)::numeric bonus,
        coalesce((select sum(adj.amount) from personnel_adjustments adj where adj.restaurant_id=m.restaurant_id and adj.member_id=m.id and adj.pay_month=$2::date and adj.adjustment_type='deduction'),0)::numeric deductions
      from restaurant_members m join app_users u on u.id=m.user_id left join personnel_profiles p on p.restaurant_id=m.restaurant_id and p.member_id=m.id
      left join work_summary w on w.member_id=m.id
      where m.restaurant_id=$1 and m.role<>'owner' and coalesce(p.employment_status,'active')='active' order by name`, [a.restaurantId, payMonth]);
        const lines = details.rows.map((e) => {
            const rate = Number(e.pay_rate), factor = Number(e.overtime_multiplier);
            const hours = Number(e.total_hours), overtime = Number(e.overtime_hours), absentDays = Number(e.absent_days);
            const absence = e.pay_basis === "monthly" ? rate / 30 * absentDays : 0;
            const basePay = e.pay_basis === "hourly" ? Math.max(0, hours - overtime) * rate : e.pay_basis === "daily" ? Number(e.work_days) * rate : rate;
            const overtimeRate = e.pay_basis === "hourly" ? rate : rate / (e.pay_basis === "daily" ? 8 : 240);
            const overtimePay = overtime * overtimeRate * factor;
            const gross = basePay - absence + overtimePay;
            return { member_id: e.member_id, name: e.name, pay_basis: e.pay_basis, base_pay: Math.round(basePay * 100) / 100, pay_rate: rate, overtime_multiplier: factor, work_days: Number(e.work_days), absent_days: absentDays, hours_worked: Math.round(hours * 100) / 100, overtime_hours: Math.round(overtime * 100) / 100, absence_deduction: Math.round(absence * 100) / 100, overtime_pay: Math.round(overtimePay * 100) / 100, bonus: Number(e.bonus), other_deductions: Number(e.deductions), net: Math.max(0, Math.round((gross + Number(e.bonus) - Number(e.deductions)) * 100) / 100) };
        });
        const total = lines.reduce((sum, line) => sum + line.net, 0);
        const result = await app.db.query(`insert into personnel_payroll_runs(restaurant_id,pay_month,total_amount,detail,created_by)
      values($1,$2,$3,$4::jsonb,$5) on conflict(restaurant_id,pay_month) do update set total_amount=excluded.total_amount,detail=excluded.detail,created_by=excluded.created_by,created_at=now()
      returning id,pay_month::text,total_amount::text,detail,created_at`, [a.restaurantId, payMonth, total, JSON.stringify(lines), a.user.id]);
        return reply.send({ ok: true, payroll: result.rows[0] });
    });
}

alter table personnel_attendance
  add column if not exists leave_quantity numeric(8,2) not null default 0,
  add column if not exists leave_unit text not null default 'day';

update personnel_attendance
set leave_quantity = 1
where attendance_status = 'leave' and leave_quantity = 0;

alter table personnel_attendance
  drop constraint if exists personnel_attendance_leave_unit_check;

alter table personnel_attendance
  add constraint personnel_attendance_leave_unit_check
  check (leave_unit in ('day', 'hour'));

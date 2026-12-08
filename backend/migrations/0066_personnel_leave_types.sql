alter table personnel_attendance
  add column if not exists leave_type text not null default ''
    check (leave_type in ('', 'annual', 'personal', 'bereavement', 'fever', 'sick', 'wedding', 'other'));

alter table personnel_attendance
  drop constraint if exists personnel_attendance_leave_type_check;

alter table personnel_attendance
  add constraint personnel_attendance_leave_type_check
  check (leave_type in (
    '', 'annual', 'personal', 'bereavement', 'fever', 'sick', 'wedding',
    'childbirth', 'spouse_birth', 'parent_care', 'unspecified', 'emergency', 'other'
  ));

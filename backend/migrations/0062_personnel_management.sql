create table personnel_profiles (
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  member_id uuid not null references restaurant_members(id) on delete cascade,
  position text not null default '',
  employment_status text not null default 'active' check (employment_status in ('active','inactive')),
  started_on date,
  monthly_salary numeric(12,2) not null default 0 check (monthly_salary >= 0),
  updated_at timestamptz not null default now(),
  primary key (restaurant_id, member_id)
);

create table personnel_shifts (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  member_id uuid not null references restaurant_members(id) on delete cascade,
  shift_date date not null,
  start_time time not null,
  end_time time not null,
  note text not null default '',
  created_by uuid references app_users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (end_time <> start_time)
);
create index personnel_shifts_restaurant_date_idx on personnel_shifts(restaurant_id, shift_date desc);

create table personnel_attendance (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  member_id uuid not null references restaurant_members(id) on delete cascade,
  work_date date not null,
  check_in timestamptz,
  check_out timestamptz,
  attendance_status text not null default 'present' check (attendance_status in ('present','absent','leave')),
  note text not null default '',
  recorded_by uuid references app_users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (restaurant_id, member_id, work_date),
  check (check_out is null or check_in is not null)
);
create index personnel_attendance_restaurant_date_idx on personnel_attendance(restaurant_id, work_date desc);

create table personnel_adjustments (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  member_id uuid not null references restaurant_members(id) on delete cascade,
  pay_month date not null,
  adjustment_type text not null check (adjustment_type in ('bonus','deduction')),
  amount numeric(12,2) not null check (amount > 0),
  note text not null default '',
  created_by uuid references app_users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index personnel_adjustments_month_idx on personnel_adjustments(restaurant_id, pay_month, member_id);

create table personnel_payroll_runs (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  pay_month date not null,
  total_amount numeric(14,2) not null,
  detail jsonb not null,
  created_by uuid references app_users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (restaurant_id, pay_month)
);

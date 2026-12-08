alter table personnel_profiles
  add column if not exists pay_basis text not null default 'monthly'
    check (pay_basis in ('monthly','hourly')),
  add column if not exists hourly_rate numeric(12,2) not null default 0
    check (hourly_rate >= 0),
  add column if not exists overtime_multiplier numeric(4,2) not null default 1
    check (overtime_multiplier between 1 and 5);

alter table personnel_profiles
  add column if not exists employee_code text,
  add column if not exists contact_phone text not null default '',
  add column if not exists branch_id uuid references restaurants(id) on delete set null,
  add column if not exists pay_rate numeric(12,2) not null default 0 check (pay_rate >= 0),
  add column if not exists weekly_holiday smallint check (weekly_holiday between 0 and 6),
  add column if not exists photo_data text not null default '' check (length(photo_data) <= 700000);

alter table personnel_profiles drop constraint if exists personnel_profiles_pay_basis_check;
alter table personnel_profiles add constraint personnel_profiles_pay_basis_check
  check (pay_basis in ('daily','hourly','monthly'));

alter table personnel_profiles drop constraint if exists personnel_profiles_employment_status_check;
update personnel_profiles set employment_status='suspended' where employment_status='inactive';
alter table personnel_profiles add constraint personnel_profiles_employment_status_check
  check (employment_status in ('active','suspended','resigned'));

update personnel_profiles
set pay_rate = case when pay_basis='hourly' then hourly_rate else monthly_salary end
where pay_rate=0;

with numbered as (
  select p.restaurant_id,p.member_id,row_number() over (partition by p.restaurant_id order by m.created_at,m.id) as employee_number
  from personnel_profiles p join restaurant_members m on m.id=p.member_id and m.restaurant_id=p.restaurant_id
)
update personnel_profiles p
set employee_code='EMP'||lpad(numbered.employee_number::text,3,'0')
from numbered
where numbered.restaurant_id=p.restaurant_id and numbered.member_id=p.member_id and p.employee_code is null;

create unique index if not exists personnel_profiles_employee_code_idx
  on personnel_profiles(restaurant_id,employee_code) where employee_code is not null;

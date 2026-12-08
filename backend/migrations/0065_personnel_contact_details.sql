alter table personnel_profiles
  add column if not exists starting_salary numeric(12,2) not null default 0 check (starting_salary >= 0),
  add column if not exists current_address text not null default '' check (length(current_address) <= 300),
  add column if not exists current_district text not null default '' check (length(current_district) <= 100),
  add column if not exists current_province text not null default '' check (length(current_province) <= 100),
  add column if not exists emergency_contact_name text not null default '' check (length(emergency_contact_name) <= 150),
  add column if not exists emergency_contact_phone text not null default '' check (length(emergency_contact_phone) <= 40);

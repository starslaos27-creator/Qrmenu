create table if not exists car_booking_vehicles (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id),
  created_by uuid not null references app_users(id),
  company_name text not null,
  registration text not null,
  vehicle_type text not null,
  seat_count integer not null check (seat_count between 1 and 999),
  route text not null,
  exterior_image text,
  interior_image text,
  created_at timestamptz not null default now()
);
create index if not exists car_booking_vehicles_restaurant_idx on car_booking_vehicles (restaurant_id, created_at desc);

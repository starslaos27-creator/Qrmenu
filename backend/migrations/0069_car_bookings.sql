create table if not exists car_bookings (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id),
  created_by uuid not null references app_users(id),
  booking_type text not null,
  details jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists car_bookings_restaurant_created_idx on car_bookings (restaurant_id, created_at desc);

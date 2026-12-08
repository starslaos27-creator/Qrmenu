alter table car_booking_vehicles add column if not exists trip_details jsonb not null default '{}'::jsonb;

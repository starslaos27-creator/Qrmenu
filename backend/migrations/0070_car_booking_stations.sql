create table if not exists car_booking_countries (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id),
  name text not null check (length(trim(name)) between 1 and 120),
  unique (restaurant_id, name),
  unique (restaurant_id, id)
);
create table if not exists car_booking_stations (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  country_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 160),
  foreign key (restaurant_id, country_id) references car_booking_countries(restaurant_id, id),
  unique (restaurant_id, country_id, name)
);

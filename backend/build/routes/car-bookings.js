import { requireRestaurantAccess } from '../security/authorization.js';
const types = ['จองที่นั่งรถเมล์โดยสาร', 'จองรถตู้โดยสาร', 'จองรถทัวร์ท่องเที่ยว', 'จองรถแท็กซี่', 'จองรถระหว่างประเทศ'];
const fields = ['bus_type', 'origin_country', 'destination_country', 'origin', 'destination', 'origin_station', 'destination_station', 'children_under_six', 'departure_date', 'departure_time', 'passengers', 'trip_type', 'return_date', 'seat', 'duration', 'itinerary', 'pickup_details', 'border_crossing', 'contact_name', 'phone', 'email', 'notes'];
const uuid = (value) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
export async function registerCarBookingRoutes(app, env) {
    const base = '/api/restaurants/:restaurantId/car-bookings';
    async function access(request, reply) {
        if (!uuid(request.params.restaurantId)) {
            reply.code(400).send({ error: 'INVALID_ID' });
            return null;
        }
        return requireRestaurantAccess(request, reply, env, request.params.restaurantId, ['owner', 'staff', 'waiter', 'cook']);
    }
    app.get(base, async (request, reply) => {
        if (!await access(request, reply))
            return;
        const result = await app.db.query('select id, booking_type, details, created_at from car_bookings where restaurant_id=$1 order by created_at desc limit 100', [request.params.restaurantId]);
        return { bookings: result.rows };
    });
    app.get(`${base}/vehicles`, async (request, reply) => {
        if (!await access(request, reply))
            return;
        const result = await app.db.query('select id,company_name,registration,vehicle_type,seat_count,route,trip_details,exterior_image,interior_image from car_booking_vehicles where restaurant_id=$1 order by created_at desc limit 20', [request.params.restaurantId]);
        return { vehicles: result.rows };
    });
    app.post(`${base}/vehicles`, { bodyLimit: 2700000 }, async (request, reply) => {
        const member = await access(request, reply);
        if (!member)
            return;
        const body = request.body || {};
        const value = (key, max) => typeof body[key] === 'string' && body[key].trim().length > 0 && body[key].trim().length <= max;
        const image = (item) => item == null || item === '' || (typeof item === 'string' && item.length <= 1333360 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(item) && Buffer.from(item.slice(item.indexOf(',') + 1), 'base64').length <= 1000000);
        if (!value('company_name', 200) || !value('registration', 80) || !['รถนั่ง', 'รถนอน'].includes(body.vehicle_type) || !Number.isInteger(body.seat_count) || body.seat_count < 1 || body.seat_count > 999 || (body.route != null && (typeof body.route !== 'string' || body.route.length > 500)) || !image(body.exterior_image) || !image(body.interior_image))
            return reply.code(400).send({ error: 'INVALID_BODY' });
        const trip = {};
        if (!body.trip_details || typeof body.trip_details !== 'object' || Array.isArray(body.trip_details))
            return reply.code(400).send({ error: 'INVALID_BODY' });
        for (const key of ['origin', 'destination', 'origin_station', 'destination_station', 'departure_date', 'departure_time', 'passengers', 'children_under_six', 'trip_type', 'return_date', 'seat']) {
            const item = body.trip_details[key];
            if (item != null && (typeof item !== 'string' || item.length > 200))
                return reply.code(400).send({ error: 'INVALID_BODY' });
            if (typeof item === 'string')
                trip[key] = item.trim();
        }
        if (['origin', 'destination', 'departure_date', 'departure_time', 'passengers'].some(key => !trip[key]) || !/^\d{4}-\d{2}-\d{2}$/.test(trip.departure_date) || !/^\d{2}:\d{2}$/.test(trip.departure_time) || !/^[1-9]\d{0,2}$/.test(trip.passengers) || (trip.children_under_six && !/^(0|[1-9]\d{0,2})$/.test(trip.children_under_six)) || (trip.trip_type && !['เที่ยวเดียว', 'ไป-กลับ'].includes(trip.trip_type)) || (trip.return_date && !/^\d{4}-\d{2}-\d{2}$/.test(trip.return_date)) || (trip.trip_type === 'ไป-กลับ' && (!trip.return_date || trip.return_date < trip.departure_date)))
            return reply.code(400).send({ error: 'INVALID_BODY' });
        const result = await app.db.query('insert into car_booking_vehicles(restaurant_id,created_by,company_name,registration,vehicle_type,seat_count,route,exterior_image,interior_image,trip_details) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb) returning id,company_name,registration,vehicle_type,seat_count,route,trip_details', [member.restaurantId, member.user.id, body.company_name.trim(), body.registration.trim(), body.vehicle_type, body.seat_count, (body.route || '').trim(), body.exterior_image || null, body.interior_image || null, JSON.stringify(trip)]);
        return reply.code(201).send({ vehicle: result.rows[0] });
    });
    app.get(`${base}/locations`, async (request, reply) => {
        if (!await access(request, reply))
            return;
        const countries = await app.db.query('select id,name from car_booking_countries where restaurant_id=$1 order by name', [request.params.restaurantId]);
        const stations = await app.db.query('select id,country_id,name from car_booking_stations where restaurant_id=$1 order by name', [request.params.restaurantId]);
        return { countries: countries.rows, stations: stations.rows };
    });
    app.post(`${base}/countries`, async (request, reply) => {
        if (!await access(request, reply))
            return;
        const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';
        if (!name || name.length > 120)
            return reply.code(400).send({ error: 'INVALID_BODY' });
        const result = await app.db.query('insert into car_booking_countries(restaurant_id,name) values($1,$2) on conflict (restaurant_id,name) do nothing returning id,name', [request.params.restaurantId, name]);
        if (!result.rows[0])
            return reply.code(409).send({ error: 'DUPLICATE_COUNTRY' });
        return reply.code(201).send({ country: result.rows[0] });
    });
    app.post(`${base}/stations`, async (request, reply) => {
        if (!await access(request, reply))
            return;
        const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';
        const countryId = request.body?.country_id;
        if (!name || name.length > 160 || !uuid(countryId))
            return reply.code(400).send({ error: 'INVALID_BODY' });
        const result = await app.db.query(`insert into car_booking_stations(restaurant_id,country_id,name)
      select restaurant_id,id,$3 from car_booking_countries where restaurant_id=$1 and id=$2
      on conflict (restaurant_id,country_id,name) do nothing returning id,country_id,name`, [request.params.restaurantId, countryId, name]);
        if (!result.rows[0])
            return reply.code(409).send({ error: 'COUNTRY_NOT_FOUND_OR_DUPLICATE_STATION' });
        return reply.code(201).send({ station: result.rows[0] });
    });
    app.post(base, async (request, reply) => {
        const member = await access(request, reply);
        if (!member)
            return;
        const body = request.body;
        if (!body || !types.includes(body.booking_type) || !body.details || typeof body.details !== 'object' || Array.isArray(body.details))
            return reply.code(400).send({ error: 'INVALID_BODY' });
        const details = {};
        for (const field of fields) {
            const value = body.details[field];
            if (value != null && (typeof value !== 'string' || value.length > 2000))
                return reply.code(400).send({ error: 'INVALID_BODY' });
            if (typeof value === 'string')
                details[field] = value.trim();
        }
        if (body.booking_type === types[0] && !['รถนั่ง', 'รถนอน'].includes(details.bus_type))
            return reply.code(400).send({ error: 'INVALID_BODY' });
        if (details.children_under_six && !/^(0|[1-9]\d{0,2})$/.test(details.children_under_six))
            return reply.code(400).send({ error: 'INVALID_BODY' });
        if (['origin', 'destination', 'departure_date', 'departure_time', 'passengers', 'contact_name', 'phone'].some(key => !details[key]) || !/^\d{4}-\d{2}-\d{2}$/.test(details.departure_date) || !/^\d{2}:\d{2}$/.test(details.departure_time) || !/^[1-9]\d{0,2}$/.test(details.passengers) || (body.booking_type === types[4] && (!details.origin_country || !details.destination_country)))
            return reply.code(400).send({ error: 'INVALID_BODY' });
        const result = await app.db.query('insert into car_bookings(restaurant_id,created_by,booking_type,details) values($1,$2,$3,$4::jsonb) returning id,booking_type,details,created_at', [member.restaurantId, member.user.id, body.booking_type, JSON.stringify(details)]);
        return reply.code(201).send({ booking: result.rows[0] });
    });
}

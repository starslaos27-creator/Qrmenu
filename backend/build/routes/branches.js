import { requireRestaurantAccess } from "../security/authorization.js";
const uuid = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const date = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
async function ownerAccess(request, reply, env) {
    const restaurantId = request.params.restaurantId;
    if (!uuid(restaurantId)) {
        reply.code(400).send({ ok: false, error: "INVALID_ID" });
        return null;
    }
    const access = await requireRestaurantAccess(request, reply, env, restaurantId);
    if (!access)
        return null;
    if (access.role !== "owner") {
        reply.code(403).send({ ok: false, error: "FORBIDDEN" });
        return null;
    }
    return access;
}
export async function registerBranchRoutes(app, env) {
    const base = "/api/restaurants/:restaurantId/branches";
    app.get(base, async (request, reply) => {
        const access = await ownerAccess(request, reply, env);
        if (!access)
            return;
        const result = await app.db.query(`select r.id,r.name,r.currency_code,r.accepting_orders,r.created_at
      from restaurants r join restaurant_members m on m.restaurant_id=r.id
      where m.user_id=$1 and m.role='owner' and r.suspended_at is null
      order by r.created_at,r.name`, [access.user.id]);
        return { ok: true, branches: result.rows };
    });
    app.post(base, async (request, reply) => {
        const access = await ownerAccess(request, reply, env);
        if (!access)
            return;
        const name = typeof request.body?.name === "string" ? request.body.name.trim() : "";
        if (!name || name.length > 200)
            return reply.code(400).send({ ok: false, error: "INVALID_BODY" });
        const client = await app.db.connect();
        try {
            await client.query("begin");
            const source = await client.query("select currency_code from restaurants where id=$1", [access.restaurantId]);
            if (!source.rows[0]) {
                await client.query("rollback");
                return reply.code(404).send({ ok: false, error: "NOT_FOUND" });
            }
            const branch = (await client.query(`insert into restaurants(user_id,name,currency_code) values($1,$2,$3) returning id,name,currency_code,accepting_orders,created_at`, [access.user.id, name, source.rows[0].currency_code])).rows[0];
            await client.query("insert into restaurant_members(restaurant_id,user_id,role,invited_email) values($1,$2,'owner',$3)", [branch.id, access.user.id, access.user.email]);
            await client.query("insert into table_zones(restaurant_id,name,sort_order) values($1,'Main',0)", [branch.id]);
            await client.query("insert into stock_locations(restaurant_id,name,is_default) values($1,'Main',true)", [branch.id]);
            await client.query("insert into finance_settings(restaurant_id,config) values($1,jsonb_build_object('currency',$2::text))", [branch.id, branch.currency_code]);
            const categoryMap = new Map();
            const categories = await client.query("select id,name,name_lo,name_en,sort_order from categories where restaurant_id=$1 order by sort_order,created_at", [access.restaurantId]);
            for (const category of categories.rows) {
                const copy = await client.query("insert into categories(restaurant_id,name,name_lo,name_en,sort_order) values($1,$2,$3,$4,$5) returning id", [branch.id, category.name, category.name_lo, category.name_en, category.sort_order]);
                categoryMap.set(category.id, copy.rows[0].id);
            }
            const menus = await client.query(`select category_id,name,name_lo,name_en,price,image_url,available,bundles,cost_price,description,track_stock,stock_barcode,low_alert_limit,unit
        from menus where restaurant_id=$1 order by created_at`, [access.restaurantId]);
            for (const menu of menus.rows) {
                await client.query(`insert into menus(restaurant_id,category_id,name,name_lo,name_en,price,image_url,available,bundles,cost_price,description,track_stock,stock_quantity,stock_barcode,low_alert_limit,unit)
          values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,0,$13,$14,$15)`, [branch.id, categoryMap.get(menu.category_id) || null, menu.name, menu.name_lo, menu.name_en, menu.price, menu.image_url, menu.available, menu.bundles, menu.cost_price, menu.description, menu.track_stock, menu.stock_barcode, menu.low_alert_limit, menu.unit]);
            }
            await client.query("insert into audit_logs(restaurant_id,actor_user_id,action,target_id,details) values($1,$2,'branch.created',$3,$4::jsonb)", [access.restaurantId, access.user.id, branch.id, JSON.stringify({ branch_name: name, copied_categories: categories.rowCount, copied_menus: menus.rowCount, stock_initialized_at_zero: true })]);
            await client.query("commit");
            return reply.code(201).send({ ok: true, branch });
        }
        catch (error) {
            await client.query("rollback");
            throw error;
        }
        finally {
            client.release();
        }
    });
    app.patch(`${base}/:branchId`, async (request, reply) => {
        const access = await ownerAccess(request, reply, env);
        if (!access)
            return;
        const branchId = request.params.branchId;
        const name = typeof request.body?.name === "string" ? request.body.name.trim() : "";
        if (!uuid(branchId))
            return reply.code(400).send({ ok: false, error: "INVALID_ID" });
        if (!name || name.length > 200)
            return reply.code(400).send({ ok: false, error: "INVALID_BODY" });
        const result = await app.db.query(`update restaurants r set name=$3,updated_at=now()
      where r.id=$1 and exists(select 1 from restaurant_members m where m.restaurant_id=r.id and m.user_id=$2 and m.role='owner')
      returning r.id,r.name,r.currency_code,r.accepting_orders,r.created_at`, [branchId, access.user.id, name]);
        if (!result.rows[0])
            return reply.code(404).send({ ok: false, error: "NOT_FOUND" });
        await app.db.query("insert into audit_logs(restaurant_id,actor_user_id,action,target_id,details) values($1,$2,'branch.updated',$3,$4::jsonb)", [branchId, access.user.id, branchId, JSON.stringify({ branch_name: name })]);
        return { ok: true, branch: result.rows[0] };
    });
    app.get(`${base}/sales`, async (request, reply) => {
        const access = await ownerAccess(request, reply, env);
        if (!access)
            return;
        const from = request.query?.from, to = request.query?.to;
        if (!date(from) || !date(to) || from > to || (Date.parse(to) - Date.parse(from)) / 86400000 > 366)
            return reply.code(400).send({ ok: false, error: "INVALID_DATE_RANGE" });
        const result = await app.db.query(`select r.id branch_id,r.name branch_name,r.currency_code,
      (o.paid_at at time zone 'Asia/Vientiane')::date::text sale_date,
      count(o.id)::int order_count,coalesce(sum(coalesce(o.settled_total,o.total)),0)::text sales
      from restaurants r join restaurant_members m on m.restaurant_id=r.id and m.user_id=$1 and m.role='owner'
      left join orders o on o.restaurant_id=r.id and o.paid=true and o.status<>'cancelled'
        and (o.paid_at at time zone 'Asia/Vientiane')::date between $2::date and $3::date
      where r.suspended_at is null group by r.id,r.name,r.currency_code,sale_date
      order by r.name,sale_date`, [access.user.id, from, to]);
        return { ok: true, sales: result.rows, from, to };
    });
}

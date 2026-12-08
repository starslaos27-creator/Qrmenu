const CYCLE_MS = 30 * 24 * 60 * 60 * 1000;
const GRACE_MS = 48 * 60 * 60 * 1000;
type Queryable = { query: (sql: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

export async function getOrderFeeBillingState(db: Queryable, restaurantId: string, testMode: boolean, now = Date.now()) {
  const result = await db.query(`with anchor as (
    select min(paid_at) as first_bill_at
    from bill_payment_details
    where restaurant_id=$1 and reopened_at is null
  ), outstanding as (
    select b.id, b.paid_at, b.bill_total,
      exists(select 1 from order_fee_request_bills l join order_fee_requests f on f.id=l.request_id
        where l.bill_id=b.id and f.status='pending' and f.is_test=$2) as pending,
      case when b.bill_total < 50000 then 0 when b.bill_total < 100000 then 200
        when b.bill_total < 250000 then 300 when b.bill_total < 400000 then 400
        when b.bill_total < 1000000 then 500 when b.bill_total < 1500000 then 1000
        when b.bill_total < 2500000 then 1250 else 1450 end as fee
    from bill_payment_details b
    where b.restaurant_id=$1 and b.reopened_at is null
      and not exists(select 1 from order_fee_request_bills l join order_fee_requests f on f.id=l.request_id
        where l.bill_id=b.id and f.status='approved' and f.is_test=$2)
  ), totals as (
    select coalesce(sum(fee),0)::text as fee_lak, count(*)::int as bill_count,
      min(paid_at) filter (where fee > 0) as oldest_due_at,
      min(paid_at) filter (where fee > 0 and not pending) as oldest_payable_at from outstanding
  )
  select a.first_bill_at, totals.fee_lak as outstanding_fee_lak, totals.bill_count as outstanding_bill_count, totals.oldest_due_at, totals.oldest_payable_at,
    (select exists(select 1 from order_fee_requests f where f.restaurant_id=$1 and f.status='pending' and f.is_test=$2)) as has_pending_request
  from anchor a cross join totals`, [restaurantId, testMode]);

  const row = result.rows[0] || {};
  const firstBillAt = row.first_bill_at ? Date.parse(String(row.first_bill_at)) : null;
  const oldestDueAt = row.oldest_due_at ? Date.parse(String(row.oldest_due_at)) : null;
  const oldestPayableAt = row.oldest_payable_at ? Date.parse(String(row.oldest_payable_at)) : null;
  const payableCycle = oldestPayableAt === null ? null : {startAt:new Date(oldestPayableAt).toISOString(),endAt:new Date(now).toISOString(),cutoffAt:new Date(now + 1).toISOString(),payBy:new Date(oldestPayableAt + CYCLE_MS).toISOString()};
  const currentCycle = payableCycle;
  let payableBillCount = 0;
  let payableFeeLak = "0";
  if (payableCycle) {
    const due = await db.query(`select count(*)::int as bill_count,
      coalesce(sum(case when b.bill_total < 50000 then 0 when b.bill_total < 100000 then 200
        when b.bill_total < 250000 then 300 when b.bill_total < 400000 then 400
        when b.bill_total < 1000000 then 500 when b.bill_total < 1500000 then 1000
        when b.bill_total < 2500000 then 1250 else 1450 end),0)::text as fee_lak
      from bill_payment_details b
      where b.restaurant_id=$1 and b.reopened_at is null and b.paid_at < $2::timestamptz
        and not exists(select 1 from order_fee_request_bills l join order_fee_requests f on f.id=l.request_id
          where l.bill_id=b.id and f.status in ('approved','pending') and f.is_test=$3)`, [restaurantId, payableCycle.cutoffAt, testMode]);
    payableBillCount = Number(due.rows[0]?.bill_count || 0);
    payableFeeLak = String(due.rows[0]?.fee_lak || "0");
  }
  const dueAt = oldestDueAt === null ? null : new Date(oldestDueAt + CYCLE_MS).toISOString();
  const overdue = dueAt !== null && now >= Date.parse(dueAt);
  const restrictionAt = dueAt ? new Date(Date.parse(dueAt) + GRACE_MS).toISOString() : null;
  const graceExpired = restrictionAt !== null && now >= Date.parse(restrictionAt);
  const exemptRestaurants = (process.env.ORDER_FEE_EXEMPT_RESTAURANT_IDS || '').split(',').map(id => id.trim()).filter(Boolean);
  const exempt = process.env.NODE_ENV !== 'production' && exemptRestaurants.includes(restaurantId);

  return {
    firstBillAt: firstBillAt === null ? null : new Date(firstBillAt).toISOString(),
    currentCycle,
    payableCycle,
    payableBillCount,
    payableFeeLak,
    outstandingBillCount: Number(row.outstanding_bill_count || 0),
    outstandingFeeLak: String(row.outstanding_fee_lak || "0"),
    hasPendingRequest: Boolean(row.has_pending_request),
    overdue,
    dueAt,
    restrictionAt,
    restricted: !exempt && graceExpired && Number(row.outstanding_fee_lak || 0) > 0,
  };
}

export function isOrderFeeRestrictedPath(path: string) {
  return /\/api\/restaurants\/[^/]+\/(?:inventory|stock-deposits|menu|menus|categories|tables|table-qr|qr|orders|bills|kitchen)(?:\/|\?|$)/i.test(path);
}

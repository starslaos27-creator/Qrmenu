import assert from "node:assert/strict";
import { getOrderFeeBillingState, isOrderFeeRestrictedPath } from "../src/security/order-fee-billing.js";

const day = 86400000;
const origin = Date.parse("2026-01-05T03:00:00.000Z");
async function state(now: number, oldest: number | null, pending = false, oldestPayable = oldest) {
  const db = { async query(sql: string) {
    if (sql.includes("with anchor")) return { rows: [{ first_bill_at: new Date(origin), oldest_due_at: oldest === null ? null : new Date(oldest), oldest_payable_at: oldestPayable === null ? null : new Date(oldestPayable), outstanding_fee_lak: oldest === null ? "0" : "200", outstanding_bill_count: oldest === null ? 0 : 1, has_pending_request: pending }] };
    return { rows: [{ bill_count: 1, fee_lak: "200" }] };
  } };
  return getOrderFeeBillingState(db, "shop", false, now);
}

const fresh = await state(origin + day, origin);
assert.equal(fresh.payableCycle?.payBy, new Date(origin + 30 * day).toISOString());
assert.equal(fresh.payableFeeLak, "200");
assert.equal(fresh.restricted, false);
assert.equal((await state(origin + 30 * day, origin)).overdue, true);
assert.equal((await state(origin + 30 * day, origin)).restricted, false);
assert.equal((await state(origin + 32 * day - 1, origin)).restricted, false);
assert.equal((await state(origin + 32 * day, origin)).restricted, true);
assert.equal((await state(origin + 30 * day, null, true)).restricted, false);
assert.equal((await state(origin + 32 * day, origin, true)).restricted, true);
const awaitingReview = await state(origin + 32 * day, origin, true, null);
assert.equal(awaitingReview.restricted, true);
assert.equal(awaitingReview.payableCycle, null);
assert.equal(awaitingReview.hasPendingRequest, true);
const withNewDebt = await state(origin + 32 * day, origin, true, origin + 31 * day);
assert.equal(withNewDebt.restricted, true);
assert.equal(withNewDebt.payableCycle?.startAt, new Date(origin + 31 * day).toISOString());
assert.equal((await state(origin + 32 * day, null)).restricted, false);
assert.equal((await state(origin + 40 * day, origin + 39 * day)).restricted, false);
assert.equal(isOrderFeeRestrictedPath("/api/restaurants/shop/order-fee-requests"), false);
assert.equal(isOrderFeeRestrictedPath("/api/restaurants/shop/order-fee-status"), false);
assert.equal(isOrderFeeRestrictedPath("/api/restaurants/shop/orders"), true);
console.log("Order fee deadline checks passed");

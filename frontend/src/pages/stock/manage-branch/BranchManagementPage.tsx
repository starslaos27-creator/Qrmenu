import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ApiError, apiRequest } from "../../../shared/api/client";

type Branch = { id: string; name: string; currency_code: string; accepting_orders: boolean; created_at: string };
type BranchMenu = { id: string; name: string; unit: string | null; stock_quantity: number | string; track_stock: boolean; stock_barcode?: string | null };
type Sale = { branch_id: string; branch_name: string; currency_code: string; sale_date: string | null; order_count: number; sales: string };

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const money = (value: number | string) => Number(value || 0).toLocaleString("th-TH", { maximumFractionDigits: 2 });

export default function BranchManagementPage({ restaurantId }: { restaurantId: string }) {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState("");
  const [from, setFrom] = useState(`${today().slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  const [sourceId, setSourceId] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [sourceMenus, setSourceMenus] = useState<BranchMenu[]>([]);
  const [destinationMenus, setDestinationMenus] = useState<BranchMenu[]>([]);
  const [sourceMenuId, setSourceMenuId] = useState("");
  const [destinationMenuId, setDestinationMenuId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [stockAction, setStockAction] = useState("purchase");
  const [stockLoading, setStockLoading] = useState(false);
  const sourceMenu = sourceMenus.find((menu) => menu.id === sourceMenuId);
  const compatibleDestinationMenus = useMemo(() => destinationMenus.filter((menu) => sourceMenu?.unit && menu.unit?.trim().toLowerCase() === sourceMenu.unit.trim().toLowerCase()), [destinationMenus, sourceMenu]);

  async function loadBranches() {
    const result = await apiRequest<{ branches: Branch[] }>(`/api/restaurants/${restaurantId}/branches`);
    setBranches(result.branches);
    setSourceId((current) => result.branches.some((branch) => branch.id === current) ? current : result.branches[0]?.id || "");
    setDestinationId((current) => result.branches.some((branch) => branch.id === current) && current !== sourceId ? current : result.branches.find((branch) => branch.id !== sourceId)?.id || "");
  }
  useEffect(() => {
    let cancelled = false;
    apiRequest<{ branches: Branch[] }>(`/api/restaurants/${restaurantId}/branches`).then((result) => {
      if (cancelled) return;
      setBranches(result.branches);
      setSourceId(result.branches[0]?.id || "");
      setDestinationId(result.branches[1]?.id || "");
    }).catch((cause) => { if (!cancelled) setError(cause instanceof ApiError ? `โหลดสาขาไม่สำเร็จ (${cause.code})` : "โหลดสาขาไม่สำเร็จ"); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [restaurantId]);

  async function submit(path: string, method: "POST" | "PATCH", body: unknown) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try { await apiRequest(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); await loadBranches(); setNotice("บันทึกข้อมูลสาขาแล้ว"); }
    catch (cause) { setError(cause instanceof ApiError ? `บันทึกไม่สำเร็จ (${cause.code})` : "บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง"); }
    finally { setBusy(false); }
  }
  async function createBranch(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const name = newName.trim(); if (!name) return; await submit(`/api/restaurants/${restaurantId}/branches`, "POST", { name }); setNewName(""); }
  async function renameBranch(event: FormEvent<HTMLFormElement>, branch: Branch) { event.preventDefault(); const name = String(new FormData(event.currentTarget).get("name") || "").trim(); if (!name) return; await submit(`/api/restaurants/${restaurantId}/branches/${branch.id}`, "PATCH", { name }); setEditing(""); }
  async function loadSales(event?: FormEvent) {
    event?.preventDefault(); setError("");
    try { const result = await apiRequest<{ sales: Sale[] }>(`/api/restaurants/${restaurantId}/branches/sales?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`); setSales(result.sales); }
    catch (cause) { setError(cause instanceof ApiError ? `โหลดรายงานไม่สำเร็จ (${cause.code})` : "โหลดรายงานไม่สำเร็จ"); }
  }
  function changeSource(branchId: string) {
    setSourceId(branchId);
    if (destinationId === branchId) setDestinationId(branches.find((branch) => branch.id !== branchId)?.id || "");
  }
  useEffect(() => { if (!loading) void loadSales(); }, [loading, restaurantId]);
  useEffect(() => {
    if (!sourceId) return;
    let cancelled = false; setStockLoading(true); setSourceMenus([]); setSourceMenuId("");
    apiRequest<{ menus: BranchMenu[] }>(`/api/restaurants/${sourceId}/menus`).then((result) => { if (!cancelled) { setSourceMenus(result.menus); setSourceMenuId(result.menus.find((menu) => menu.track_stock)?.id || result.menus[0]?.id || ""); } }).catch((cause) => { if (!cancelled) setError(cause instanceof ApiError ? `โหลดคลังสาขาต้นทางไม่สำเร็จ (${cause.code})` : "โหลดคลังสาขาต้นทางไม่สำเร็จ"); }).finally(() => { if (!cancelled) setStockLoading(false); });
    return () => { cancelled = true; };
  }, [sourceId]);
  useEffect(() => {
    if (!destinationId) { setDestinationMenus([]); setDestinationMenuId(""); return; }
    let cancelled = false; setDestinationMenus([]); setDestinationMenuId("");
    apiRequest<{ menus: BranchMenu[] }>(`/api/restaurants/${destinationId}/menus`).then((result) => { if (!cancelled) setDestinationMenus(result.menus); }).catch((cause) => { if (!cancelled) setError(cause instanceof ApiError ? `โหลดคลังสาขาปลายทางไม่สำเร็จ (${cause.code})` : "โหลดคลังสาขาปลายทางไม่สำเร็จ"); });
    return () => { cancelled = true; };
  }, [destinationId]);

  async function transferStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sourceMenu || !destinationId || !destinationMenuId || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0 || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await apiRequest(`/api/restaurants/${sourceId}/menus/${sourceMenu.id}/stock-transfers`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ destination_restaurant_id: destinationId, destination_menu_id: destinationMenuId, quantity: Number(quantity), request_id: crypto.randomUUID(), note: "โอนจากหน้าจัดการสาขา" }) });
      setNotice("โอนสต็อกระหว่างสาขาแล้ว"); setQuantity("");
      const [source, destination] = await Promise.all([apiRequest<{ menus: BranchMenu[] }>(`/api/restaurants/${sourceId}/menus`), apiRequest<{ menus: BranchMenu[] }>(`/api/restaurants/${destinationId}/menus`)]);
      setSourceMenus(source.menus); setDestinationMenus(destination.menus);
    } catch (cause) { setError(cause instanceof ApiError ? `โอนสต็อกไม่สำเร็จ (${cause.code})` : "โอนสต็อกไม่สำเร็จ กรุณาตรวจสอบยอดคงเหลือและหน่วยสินค้า"); }
    finally { setBusy(false); }
  }
  async function adjustBranchStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sourceMenu || !Number.isFinite(Number(quantity)) || Number(quantity) < 0 || (stockAction !== "adjustment" && Number(quantity) === 0) || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await apiRequest(`/api/restaurants/${sourceId}/menus/${sourceMenu.id}/stock-adjustments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ movement_type: stockAction, quantity: Number(quantity), ...(stockAction === "adjustment" ? { expected_quantity: Number(sourceMenu.stock_quantity) || 0 } : {}), note: "ปรับสต็อกจากหน้าจัดการสาขา", request_id: crypto.randomUUID() }) });
      setNotice("ปรับสต็อกของสาขาแล้ว"); setQuantity("");
      const result = await apiRequest<{ menus: BranchMenu[] }>(`/api/restaurants/${sourceId}/menus`); setSourceMenus(result.menus);
    } catch (cause) { setError(cause instanceof ApiError ? `ปรับสต็อกไม่สำเร็จ (${cause.code})` : "ปรับสต็อกไม่สำเร็จ กรุณาตรวจยอดคงเหลือ"); }
    finally { setBusy(false); }
  }

  const branchTotals = branches.map((branch) => {
    const rows = sales.filter((item) => item.branch_id === branch.id);
    return { branch, amount: rows.reduce((total, item) => total + Number(item.sales || 0), 0), orders: rows.reduce((total, item) => total + Number(item.order_count || 0), 0) };
  });

  return <main className="min-h-full bg-slate-50 p-4 text-[#174a34] sm:p-6"><div className="mx-auto max-w-6xl space-y-5">
    <header><p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-800">BRANCH MANAGEMENT</p><h1 className="mt-1 text-2xl font-semibold">จัดการสาขา</h1><p className="mt-1 text-sm text-slate-500">เพิ่มสาขา ดูยอดขาย และดูแลคลังสินค้าของแต่ละสาขา</p></header>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><header><h2 className="text-lg font-semibold">เพิ่มและแก้ไขสาขา</h2><p className="text-sm text-slate-500">แต่ละสาขามีเมนูและคลังสินค้าแยกจากกัน</p></header><form onSubmit={(event) => void createBranch(event)} className="flex flex-wrap gap-2"><input value={newName} onChange={(event) => setNewName(event.target.value)} required maxLength={200} placeholder="ชื่อสาขาใหม่" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" /><button disabled={busy} className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">เพิ่มสาขา</button></form>
      {loading ? <p className="text-sm text-slate-500">กำลังโหลดสาขา…</p> : <ul className="space-y-2">{branches.map((branch) => <li key={branch.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">{editing === branch.id ? <form onSubmit={(event) => void renameBranch(event, branch)} className="flex min-w-0 flex-1 gap-2"><input name="name" defaultValue={branch.name} required maxLength={200} className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" /><button disabled={busy} className="rounded-lg bg-emerald-800 px-3 py-2 text-sm text-white">บันทึก</button><button type="button" onClick={() => setEditing("")} className="rounded-lg border px-3 py-2 text-sm">ยกเลิก</button></form> : <><div><strong className="block text-sm">{branch.name}</strong><span className="text-xs text-slate-500">{branch.currency_code} · {branch.accepting_orders ? "เปิดรับออเดอร์" : "ปิดรับออเดอร์"}</span></div><button type="button" onClick={() => setEditing(branch.id)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">แก้ไขชื่อ</button></>}</li>)}</ul>}
    </section>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><header><h2 className="text-lg font-semibold">รายงานยอดขายแต่ละสาขา</h2><p className="text-sm text-slate-500">สรุปบิลที่ชำระแล้วในช่วงวันที่เลือก</p></header><form onSubmit={(event) => void loadSales(event)} className="flex flex-wrap items-end gap-3"><label className="grid gap-1 text-xs">ตั้งแต่วันที่<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><label className="grid gap-1 text-xs">ถึงวันที่<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><button className="rounded-lg border border-emerald-800 px-4 py-2 text-sm font-semibold text-emerald-900">แสดงรายงาน</button></form><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{branchTotals.map(({ branch, amount, orders }) => <article key={branch.id} className="rounded-xl bg-emerald-50 p-4"><h3 className="font-semibold">{branch.name}</h3><p className="mt-2 text-xl font-bold">{money(amount)} <span className="text-xs">{branch.currency_code}</span></p><p className="text-xs text-slate-500">{orders.toLocaleString("th-TH")} บิล</p></article>)}</div><div className="overflow-x-auto"><table className="w-full min-w-[500px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-2">วันที่</th><th className="p-2">สาขา</th><th className="p-2">จำนวนบิล</th><th className="p-2 text-right">ยอดขาย</th></tr></thead><tbody>{sales.filter((item) => item.sale_date).map((item) => <tr key={`${item.branch_id}-${item.sale_date}`} className="border-b"><td className="p-2">{item.sale_date}</td><td className="p-2">{item.branch_name}</td><td className="p-2">{item.order_count}</td><td className="p-2 text-right font-medium">{money(item.sales)} {item.currency_code}</td></tr>)}{sales.length === 0 && <tr><td colSpan={4} className="p-4 text-center text-sm text-slate-500">ไม่มีรายการขายในช่วงวันที่เลือก</td></tr>}</tbody></table></div></section>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><header><h2 className="text-lg font-semibold">คลังสินค้าแยกสาขา</h2><p className="text-sm text-slate-500">เลือกสาขาเพื่อดูยอดคงเหลือ รับเข้า เบิกออก และปรับยอดนับจริง</p></header><label className="grid max-w-sm gap-1 text-xs">สาขา<select value={sourceId} onChange={(event) => changeSource(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>{stockLoading ? <p className="text-sm text-slate-500">กำลังโหลดคลัง…</p> : <div className="overflow-x-auto"><table className="w-full min-w-[450px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-2">สินค้า</th><th className="p-2">บาร์โค้ด</th><th className="p-2">คงเหลือ</th><th className="p-2">ติดตามสต็อก</th></tr></thead><tbody>{sourceMenus.map((menu) => <tr key={menu.id} className="border-b"><td className="p-2">{menu.name}</td><td className="p-2">{menu.stock_barcode || "—"}</td><td className="p-2">{money(menu.stock_quantity)} {menu.unit || "หน่วย"}</td><td className="p-2">{menu.track_stock ? "เปิด" : "ปิด"}</td></tr>)}{sourceMenus.length === 0 && <tr><td colSpan={4} className="p-4 text-center text-sm text-slate-500">ยังไม่มีสินค้าในสาขานี้</td></tr>}</tbody></table></div>}
      <form onSubmit={(event) => void adjustBranchStock(event)} className="grid gap-3 border-t pt-4 sm:grid-cols-3"><label className="grid gap-1 text-xs">สินค้า<select value={sourceMenuId} onChange={(event) => setSourceMenuId(event.target.value)} required className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{sourceMenus.map((menu) => <option key={menu.id} value={menu.id}>{menu.name} · เหลือ {money(menu.stock_quantity)} {menu.unit}</option>)}</select></label><label className="grid gap-1 text-xs">รายการ<select value={stockAction} onChange={(event) => setStockAction(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="purchase">รับสินค้าเข้า</option><option value="issue">เบิก / ตัดสต็อก</option><option value="waste">ตัดของเสีย</option><option value="adjustment">ปรับเป็นยอดนับจริง</option><option value="return_in">รับคืนเข้าสต็อก</option><option value="return_out">ส่งคืนผู้จัดส่ง</option></select></label><label className="grid gap-1 text-xs">{stockAction === "adjustment" ? "ยอดนับจริง" : "จำนวน"}<input type="number" min={stockAction === "adjustment" ? "0" : "0.001"} step="0.001" required value={quantity} onChange={(event) => setQuantity(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><button disabled={busy || !sourceMenu} className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-3">บันทึกการเคลื่อนไหวสต็อก</button></form>
    </section>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><header><h2 className="text-lg font-semibold">โอนย้ายสินค้าระหว่างสาขา</h2><p className="text-sm text-slate-500">เลือกสินค้าต้นทางและสินค้าปลายทางที่ใช้หน่วยเดียวกัน</p></header><form onSubmit={(event) => void transferStock(event)} className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-xs">สาขาต้นทาง<select value={sourceId} onChange={(event) => changeSource(event.target.value)} required className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label><label className="grid gap-1 text-xs">สินค้าในสาขาต้นทาง<select value={sourceMenuId} onChange={(event) => setSourceMenuId(event.target.value)} required className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{sourceMenus.map((menu) => <option key={menu.id} value={menu.id}>{menu.name} · {money(menu.stock_quantity)} {menu.unit}</option>)}</select></label><label className="grid gap-1 text-xs">สาขาปลายทาง<select value={destinationId} onChange={(event) => setDestinationId(event.target.value)} required className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{branches.filter((branch) => branch.id !== sourceId).map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label><label className="grid gap-1 text-xs">สินค้าปลายทาง<select value={destinationMenuId} onChange={(event) => setDestinationMenuId(event.target.value)} required className="rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="">เลือกสินค้า</option>{compatibleDestinationMenus.map((menu) => <option key={menu.id} value={menu.id}>{menu.name} · {money(menu.stock_quantity)} {menu.unit}</option>)}</select></label><label className="grid gap-1 text-xs">จำนวนที่โอน<input type="number" min="0.001" max={Number(sourceMenu?.stock_quantity) || 1000000000} step="0.001" required value={quantity} onChange={(event) => setQuantity(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><div className="flex items-end"><button disabled={busy || branches.length < 2 || !sourceMenu || !compatibleDestinationMenus.length} className="w-full rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">โอนสินค้า</button></div></form></section>
  </div></main>;
}

import type { PoolClient } from 'pg';
import { getPool } from './index.js';

type Queryable = Pick<PoolClient, 'query'>;
interface ProdRow { product_id: number; name: string; price: string; image_url: string | null; calories: string; protein: string; review_count: number; sold_count: number; }
interface CustRow { id: number; full_name: string; phone: string | null; email: string; address: string | null; }
interface LineSpec { productId: number; name: string; image: string; price: number; qty: number; cal: number; pro: number; date: Date; }

const METHODS = ['vietqr', 'momo', 'cod', 'bank_card'] as const;
const round1 = (n: number) => Math.round(n * 10) / 10;

function calcTargetSold(p: ProdRow, idx: number): number {
  const price = Number(p.price);
  const priceBoost = price <= 50_000 ? 34 : price <= 100_000 ? 22 : 12;
  const starBoost = p.product_id <= 10 || idx % 5 === 0 ? 28 : (idx % 3) * 9;
  return Math.max(p.review_count * 3 + 12, 24 + priceBoost + starBoost + ((idx * 7) % 19));
}

export async function seedProductSales(client: Queryable): Promise<number> {
  const prodsRes = await client.query<ProdRow>(`
    SELECT p.product_id, p.name, p.price, p.image_url, COALESCE(nf.calories, 0)::text AS calories, COALESCE(nf.protein, 0)::text AS protein,
           COALESCE((SELECT COUNT(*)::int FROM product_reviews r WHERE r.product_id = p.product_id), 0) AS review_count,
           COALESCE((SELECT SUM(oi.quantity)::int FROM order_items oi JOIN orders o ON o.order_id = oi.order_id
                     WHERE oi.product_id = p.product_id AND o.status = 'delivered'), 0) AS sold_count
    FROM products p LEFT JOIN nutrition_facts nf ON nf.product_id = p.product_id WHERE p.status = TRUE ORDER BY p.product_id`);
  const custsRes = await client.query<CustRow>(`
    SELECT u.id, u.full_name, u.phone, u.email,
           (SELECT a.address FROM addresses a WHERE a.customer_id = u.id OR a.user_id = u.id ORDER BY a.is_default DESC, a.address_id ASC LIMIT 1) AS address
    FROM users u WHERE u.role = 'customer' AND u.email LIKE '%@example.com' ORDER BY u.id`);
  const seqRes = await client.query<{ max_seq: number }>(`SELECT COALESCE(MAX((regexp_match(order_code, '^NM-SL-(\\d+)$'))[1]::int), 0) AS max_seq FROM orders`);
  const revRes = await client.query<{ product_id: number; user_id: number; created_at: Date }>(`
    SELECT DISTINCT ON (product_id, user_id) product_id, user_id, created_at FROM product_reviews WHERE user_id IS NOT NULL ORDER BY product_id, user_id, created_at`);
  const prods = prodsRes.rows, custs = custsRes.rows;
  if (!prods.length || !custs.length) return 0;

  const custIdxById = new Map(custs.map((c, i) => [c.id, i]));
  const revByProd = new Map<number, Array<{ custIdx: number; date: Date }>>();
  for (const r of revRes.rows) {
    const ci = custIdxById.get(r.user_id);
    if (ci === undefined) continue;
    (revByProd.get(r.product_id) ?? revByProd.set(r.product_id, []).get(r.product_id)!).push({ custIdx: ci, date: new Date(new Date(r.created_at).getTime() - 3 * 86_400_000) });
  }

  const linesByCust = new Map<number, LineSpec[]>();
  for (const [pIdx, p] of prods.entries()) {
    let need = calcTargetSold(p, pIdx) - p.sold_count;
    if (need <= 0) continue;
    const price = Number(p.price), cal = Number(p.calories), pro = Number(p.protein), maxQty = price <= 45_000 ? 4 : 3;
    const reviewers = revByProd.get(p.product_id) ?? [];
    for (let step = 0; need > 0; step += 1) {
      const rev = reviewers[step], qty = Math.min(need, 1 + ((pIdx + step) % maxQty));
      const custIdx = rev ? rev.custIdx : (pIdx * 5 + step * 3) % custs.length;
      const date = rev ? rev.date : new Date(Date.now() - ((pIdx * 7 + step * 11 + 1) % 88) * 86_400_000);
      (linesByCust.get(custIdx) ?? linesByCust.set(custIdx, []).get(custIdx)!).push({ productId: p.product_id, name: p.name, image: p.image_url || '', price, qty, cal, pro, date });
      need -= qty;
    }
  }
  if (!linesByCust.size) return 0;

  let seq = seqRes.rows[0]?.max_seq ?? 0;
  const ordRows: Array<{ cust: CustRow; code: string; items: LineSpec[]; fee: number; total: number; cal: number; pro: number; method: string; ship: string; date: Date }> = [];
  for (const [custIdx, items] of linesByCust.entries()) {
    const cust = custs[custIdx]!;
    for (let i = 0; i < items.length; i += 2) {
      const chunk = items.slice(i, i + 2);
      const sub = chunk.reduce((s, it) => s + it.price * it.qty, 0), fee = sub >= 300_000 ? 0 : (seq % 2 === 0 ? 15_000 : 20_000);
      seq += 1;
      ordRows.push({
        cust, code: `NM-SL-${String(seq).padStart(5, '0')}`, items: chunk, fee, total: sub + fee,
        cal: round1(chunk.reduce((s, it) => s + it.cal * it.qty, 0)), pro: round1(chunk.reduce((s, it) => s + it.pro * it.qty, 0)),
        method: METHODS[seq % METHODS.length]!, ship: seq % 3 === 0 ? 'express_2h' : 'standard', date: chunk[0]!.date,
      });
    }
  }

  const insOrd = await client.query<{ order_id: number }>(`
    INSERT INTO orders (order_code, customer_id, user_id, receiver_name, customer_name, receiver_phone, customer_phone,
      receiver_email, customer_email, shipping_address, shipping_method, shipping_fee, total_amount, total_calories,
      total_protein, status, note, notes, payment_method, payment_status, order_date, created_at)
    SELECT * FROM UNNEST($1::varchar[], $2::int[], $2::int[], $3::varchar[], $3::varchar[], $4::varchar[], $4::varchar[],
      $5::varchar[], $5::varchar[], $6::text[], $7::varchar[], $8::numeric[], $9::numeric[], $10::numeric[], $11::numeric[],
      $12::varchar[], $13::text[], $13::text[], $14::varchar[], $15::varchar[], $16::timestamptz[], $16::timestamptz[])
    RETURNING order_id`, [
    ordRows.map(o => o.code), ordRows.map(o => o.cust.id), ordRows.map(o => o.cust.full_name),
    ordRows.map(o => o.cust.phone || '0901000000'), ordRows.map(o => o.cust.email),
    ordRows.map(o => o.cust.address || 'Cần Thơ, Việt Nam'), ordRows.map(o => o.ship),
    ordRows.map(o => o.fee), ordRows.map(o => o.total), ordRows.map(o => o.cal), ordRows.map(o => o.pro),
    ordRows.map(() => 'delivered'), ordRows.map(() => 'Đơn hàng mẫu đồng bộ lượt mua'),
    ordRows.map(o => o.method), ordRows.map(() => 'paid'), ordRows.map(o => o.date),
  ]);
  const ordIds = insOrd.rows.map(r => r.order_id);
  const oiOrdIds: number[] = [], oiPIds: number[] = [], oiNames: string[] = [], oiImgs: string[] = [];
  const oiPrices: number[] = [], oiQtys: number[] = [], oiCals: number[] = [], oiPros: number[] = [], oiSubs: number[] = [];
  ordRows.forEach((o, idx) => o.items.forEach(it => {
    oiOrdIds.push(ordIds[idx]!); oiPIds.push(it.productId); oiNames.push(it.name); oiImgs.push(it.image);
    oiPrices.push(it.price); oiQtys.push(it.qty); oiCals.push(round1(it.cal)); oiPros.push(round1(it.pro)); oiSubs.push(it.price * it.qty);
  }));
  await client.query(`INSERT INTO order_items (order_id, product_id, product_name, product_image, unit_price, quantity, calories, protein, subtotal)
    SELECT * FROM UNNEST($1::int[], $2::int[], $3::varchar[], $4::text[], $5::numeric[], $6::int[], $7::numeric[], $8::numeric[], $9::numeric[])`,
    [oiOrdIds, oiPIds, oiNames, oiImgs, oiPrices, oiQtys, oiCals, oiPros, oiSubs]);
  await client.query(`UPDATE orders SET id = order_id WHERE order_id = ANY($1::int[]) AND id IS NULL`, [ordIds]);
  await client.query(`UPDATE order_items SET id = order_item_id WHERE order_id = ANY($1::int[]) AND id IS NULL`, [ordIds]);
  await client.query(`UPDATE payments p SET id = p.payment_id, paid_at = o.order_date FROM orders o
    WHERE p.order_id = o.order_id AND p.order_id = ANY($1::int[])`, [ordIds]);
  return oiQtys.reduce((s, q) => s + q, 0);
}

if (process.argv[1]?.includes('seedSales')) {
  void (async () => {
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      console.log(`[Seed Sales] Đã nạp thêm ${await seedProductSales(client)} lượt mua sản phẩm.`);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
      await getPool().end();
    }
  })();
}

import assert from 'node:assert/strict';
import test from 'node:test';
import { findProducts, findProductById, findChatProducts, findChatProductsByQuery } from '../server/repositories/productRepository.js';
import { queryPostgres } from '../server/db/index.js';

test('product detail propagates database failures and never substitutes seeded stock', async () => {
  const unavailable = (async () => { throw new Error('Database unavailable'); }) as typeof queryPostgres;
  await assert.rejects(findProductById('prod-granola', unavailable), /Database unavailable/);
  const empty = (async () => ({ rows: [] })) as unknown as typeof queryPostgres;
  assert.equal(await findProductById('prod-granola', empty), null);
});

test('product detail maps stock directly from the database, including zero stock', async () => {
  for (const stock of [0, 23]) {
    const executeQuery = (async (_sql: string, values: unknown[]) => {
      assert.deepEqual(values, ['2']);
      return { rows: [{ id: 2, code: 'NM-02', price: '10000', stock_quantity: stock, rating: '0' }] };
    }) as unknown as typeof queryPostgres;
    assert.equal((await findProductById('2', executeQuery))?.stock, stock);
  }
});

test('product detail returns fixed packaging and product price without a secondary price source', async () => {
  const executeQuery = (async (sql: string) => {
    assert.match(sql, /p.unit, p.package_size/);
    const row = { id: 2, price: '68000', rating: '0', unit: 'jar', package_size: '250 g' };
    return { rows: [row] };
  }) as unknown as typeof queryPostgres;
  const product = await findProductById('2', executeQuery);
  assert.equal(product?.unit, 'jar');
  assert.equal(product?.package_size, '250 g');
  assert.equal(product?.price, 68000);
});

test('popular products aggregate delivered quantities and sort before pagination', async () => {
  const queries: string[] = [];
  const executeQuery = (async (sql: string) => {
    queries.push(sql);
    if (sql.trim().startsWith('SELECT COUNT(*)')) return { rows: [{ count: '2' }] };
    return {
      rows: [{
        id: 12, code: 'P12', name: 'Product', category: 'low-carb',
        category_name: 'Low-Carb', price: '10000', original_price: null,
        stock_quantity: 5, rating: '4', review_count: 0,
        calories: '20', protein: '1', carbs: '2', fat: '0', sugar: '0',
        sold_count: '17',
      }],
    };
  }) as typeof queryPostgres;
  const result = await findProducts({ sort: 'sold_desc', page: 2, limit: 1 }, true, executeQuery);
  assert.equal(result.products[0].soldCount, 17);
  assert.equal(result.products[0].rating, 4);
  assert.equal(result.products[0].reviewCount, 0);
  assert.equal(result.products[0].originalPrice, undefined);
  assert.deepEqual(result.products[0].badges, []);
  assert.equal(result.total, 2);
  assert.match(queries[0], /status = TRUE/);
  assert.match(queries[1], /status = TRUE/);
  assert.doesNotMatch(queries.join('\n'), /is_active/);
  assert.match(queries[1], /SUM\(oi.quantity\)/);
  assert.match(queries[1], /o.status = 'delivered'/);
  assert.match(queries[1], /oi.product_id = p.product_id/);
  assert.match(queries[1], /p.product_id AS id/);
  assert.match(queries[1], /c.category_id = p.category_id/);
  assert.match(queries[1], /nutrition_facts nf ON nf.product_id = p.product_id/);
  assert.match(queries[1], /AVG\(r.rating\)/);
  assert.doesNotMatch(queries[1], /p\.(base_price|is_active|category_name|rating|review_count)/);
  assert.doesNotMatch(queries[1], /p\.(best_for|is_featured|badges|original_price|slug)/);
  assert.match(queries[1], /ORDER BY sold_count DESC, id ASC\s+LIMIT/);
});

test('multiple categories share a parameterized OR filter before counting and pagination', async () => {
  const calls: { sql: string; values: unknown[] }[] = [];
  const executeQuery = (async (sql: string, values: unknown[] = []) => {
    calls.push({ sql, values: [...values] });
    return { rows: sql.trim().startsWith('SELECT COUNT(*)') ? [{ count: '0' }] : [] };
  }) as typeof queryPostgres;
  const categories = ['low-carb', 'high-protein'];
  await findProducts({ categories, page: 1, limit: 9 }, true, executeQuery);
  for (const call of calls) {
    assert.match(call.sql, /status = TRUE/);
    assert.doesNotMatch(call.sql, /is_active/);
    assert.match(call.sql, /category = ANY\(\$1::text\[\]\)/);
    assert.deepEqual(call.values[0], categories);
  }
  assert.match(calls[1].sql, /LIMIT \$2 OFFSET \$3/);
});

test('chat suggestions filter for complete nutrition before sorting and pagination', async () => {
  const calls: { sql: string; values: unknown[] }[] = [];
  const executeQuery = (async (sql: string, values: unknown[] = []) => {
    calls.push({ sql, values: [...values] });
    if (sql.trim().startsWith('SELECT COUNT(*)')) return { rows: [{ count: '1' }] };
    return {
      rows: [{
        id: 12, code: 'P12', name: 'Product', category: 'high-protein',
        category_name: 'High-Protein', price: '10000', stock_quantity: 5,
        calories: '165', protein: '31.5', carbs: '2', fat: '3', sugar: '0',
        rating: '0', review_count: 0, sold_count: '0',
      }],
    };
  }) as typeof queryPostgres;

  const products = await findChatProducts({ sort: 'protein_desc' }, executeQuery);

  assert.equal(products.length, 1);
  assert.equal(products[0]?.nutrition.protein, 31.5);
  for (const call of calls) {
    assert.match(call.sql, /calories IS NOT NULL AND protein IS NOT NULL AND carbs IS NOT NULL AND fat IS NOT NULL AND sugar IS NOT NULL/);
  }
  assert.match(calls[1]?.sql ?? '', /WHERE status = TRUE AND calories IS NOT NULL[\s\S]*ORDER BY protein DESC\s+LIMIT/);
  assert.deepEqual(calls[1]?.values, [50, 0]);
});

test('chat product detail lookup queries current active catalog by product name or SKU', async () => {
  const calls: { sql: string; values: unknown[] }[] = [];
  const executeQuery = (async (sql: string, values: unknown[] = []) => {
    calls.push({ sql, values: [...values] });
    return {
      rows: [{
        id: 63, code: 'NM-PRD-0063', name: 'Sữa chua Hy Lạp', category: 'high-protein',
        category_name: 'Giàu đạm', price: '23000', image_url: '/images/yogurt.png',
        description: 'Sữa chua giàu đạm.', ingredients: ['Sữa bò'], usage_instruction: 'Bảo quản lạnh.',
        unit: 'hũ', package_size: '100 g', status: true, stock_quantity: 59,
        calories: '96', protein: '10', carbs: '4', fat: '5', sugar: '3', fiber: '0', sodium: '0',
        rating: '0', review_count: 0, sold_count: '0',
      }],
    };
  }) as typeof queryPostgres;

  const products = await findChatProductsByQuery('Tư vấn thông tin về sản phẩm Sữa chua Hy Lạp', executeQuery);

  assert.equal(products.length, 1);
  assert.equal(products[0]?.name, 'Sữa chua Hy Lạp');
  assert.equal(products[0]?.stock, 59);
  assert.match(calls[0]?.sql ?? '', /WHERE status = TRUE AND \(.*LOWER\(COALESCE\(name, ''\)\) LIKE/s);
  assert.match(calls[0]?.sql ?? '', /ORDER BY \(.*\) DESC, id DESC\s+LIMIT 3/s);
  assert.deepEqual(calls[0]?.values, ['%sữa%', '%chua%', '%hy%', '%lạp%']);

  await findChatProductsByQuery('Sản phẩm NM-PRD-0063 có thành phần gì?', executeQuery);
  assert.ok(calls[1]?.values.includes('NM-PRD-0063'));
});

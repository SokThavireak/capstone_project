const assert = require('node:assert/strict');
const { execFileSync, spawn } = require('node:child_process');
const { createHash, randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { createServer } = require('node:net');
const { test } = require('node:test');
const { setTimeout: delay } = require('node:timers/promises');
const { Client } = require('pg');
const { parse } = require('csv-parse/sync');
require('dotenv').config({ quiet: true });

test('checkout, concurrent returns, adjustment reversal, and report download', async (t) => {
  const database = 'pidan_e2e_' + randomUUID().replaceAll('-', '');
  const connection = {
    host: process.env.DATABASE_HOST || 'localhost',
    port: Number(process.env.DATABASE_PORT || 5432),
    user: process.env.DATABASE_USER || 'pidan_pos',
    password: process.env.DATABASE_PASSWORD || 'pidan_pos_secret',
    database: process.env.DATABASE_NAME || 'postgres',
    connectionTimeoutMillis: 5000,
  };
  const postgres = new Client(connection);
  await postgres.connect();
  let api;
  let created = false;
  t.after(async () => {
    try {
      if (api && api.exitCode === null) {
        const exited = once(api, 'exit');
        api.kill();
        await exited;
      }
      if (created) await postgres.query(`DROP DATABASE "${database}" WITH (FORCE)`);
    } finally {
      await postgres.end();
    }
  });
  await postgres.query(`CREATE DATABASE "${database}"`);
  created = true;

  const listener = createServer().listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
  const password = randomUUID();
  const env = {
    ...process.env, DATABASE_NAME: database, PORT: String(port),
    ADMIN_USERNAME: 'pos_test_admin', ADMIN_PASSWORD: password,
    ENFORCE_HTTPS: 'false', COOKIE_SECURE: 'false',
  };
  for (const args of [
    ['node_modules/typeorm/cli.js', 'migration:run', '-d', 'dist/database/data-source.js'],
    ['dist/database/create-admin.js'],
  ]) execFileSync(process.execPath, args, { env, timeout: 30000 });

  const migrationCli = 'node_modules/typeorm/cli.js';
  const dataSource = 'dist/database/data-source.js';
  const migrate = (command) => execFileSync(process.execPath, [migrationCli, command, '-d', dataSource], { env, timeout: 30000 });
  const legacyToken = randomUUID();
  const legacyFixture = new Client({ ...connection, database });
  await legacyFixture.connect();
  try {
    // Recreate just the legacy session schema in the disposable database.
    await legacyFixture.query('ALTER TABLE user_sessions ALTER COLUMN id TYPE uuid USING id::uuid');
    await legacyFixture.query('DELETE FROM migrations WHERE name = $1', ['HashSessionTokens1700000000004']);
    await legacyFixture.query(`
      INSERT INTO user_sessions (id, user_id, expires_at)
      SELECT $1, id, now() + interval '1 hour' FROM users WHERE username = $2
    `, [legacyToken, env.ADMIN_USERNAME]);
  } finally {
    await legacyFixture.end();
  }
  migrate('migration:run');

  api = spawn(process.execPath, ['dist/main.js'], { env, stdio: ['ignore', 'ignore', 'inherit'] });
  const base = `http://127.0.0.1:${port}/api/v1`;
  let cookie;
  const request = (path, method = 'GET', body, headers = {}) => fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  const read = async (response) => {
    const res = await response;
    const body = await res.text();
    assert.ok(res.ok, `${res.url} returned ${res.status}: ${body}`);
    return res.headers.get('content-type')?.includes('application/json') ? JSON.parse(body) : body;
  };

  let health;
  for (let attempt = 0; attempt < 40 && !health?.ok; attempt++) {
    health = await request('/health').catch(() => undefined);
    if (!health?.ok) await delay(250);
  }
  assert.ok(health?.ok, 'API did not become healthy');
  assert.equal((await read(health)).status, 'ok');
  const legacyHeaders = { Cookie: `${env.SESSION_COOKIE_NAME || 'pidan_session'}=${legacyToken}` };
  assert.equal((await read(request('/auth/me', 'GET', undefined, legacyHeaders))).user.username, env.ADMIN_USERNAME);
  await read(request('/auth/logout', 'POST', undefined, legacyHeaders));
  assert.equal((await request('/auth/me', 'GET', undefined, legacyHeaders)).status, 401);
  const login = await request('/auth/login', 'POST', { username: env.ADMIN_USERNAME, password });
  await read(login);
  cookie = login.headers.get('set-cookie').split(';')[0];
  assert.equal((await read(request('/auth/me'))).user.username, env.ADMIN_USERNAME);
  const registration = await read(request('/auth/register', 'POST', {
    name: 'Pending staff', username: 'pending_staff', email: 'pending-staff@example.com', password,
  }));
  assert.equal(registration.status_id, 2);

  const rateInfo = await read(request('/settings/exchange-rate'));
  assert.equal(rateInfo.exchange_rate, 4100);
  assert.equal((await request('/settings/exchange-rate', 'PUT', { exchange_rate: 4050 })).status, 403);
  const product = await read(request('/products', 'POST', {
    code: 'TEST-SILK', name: 'Test silk', price: 45, stock: 10, unit: 'm',
  }));
  const stock = async () => (await read(request('/products'))).find(item => item.id === product.id).stock;
  const payload = {
    items: [{ product_id: product.id, quantity: 1.5 }],
    customer_name: '+855 Test Customer',
    payment_method: 'cash', cash_tendered_usd: 70, exchange_rate: 4100,
  };
  assert.equal((await request('/sales', 'POST', {
    ...payload, items: [{ ...payload.items[0], discount: 101 }],
  })).status, 400);
  assert.equal((await request('/sales', 'POST', {
    ...payload, global_discount: 101,
  })).status, 400);
  assert.equal((await request('/sales', 'POST', { ...payload, exchange_rate: 1 })).status, 400);
  assert.equal((await request('/sales', 'POST', { ...payload, exchange_rate: 5001 })).status, 400);
  assert.equal((await request('/sales', 'POST', {
    ...payload, items: [{ product_id: product.id, quantity: 1e-7 }],
  })).status, 400);
  const headers = { 'Idempotency-Key': randomUUID() };
  const [sale, retry] = await Promise.all([
    read(request('/sales', 'POST', payload, headers)),
    read(request('/sales', 'POST', payload, headers)),
  ]);
  assert.equal(retry.id, sale.id);
  assert.equal(sale.idempotency_key, headers['Idempotency-Key']);
  assert.equal((await read(request('/sales', 'POST', payload, headers))).id, sale.id);
  assert.equal(sale.total, 67.50);
  assert.equal(sale.raw_total_khr, 276750);
  assert.equal(sale.totalKHR, 276800);
  assert.equal(sale.khr_rounding_adjustment, 50);
  assert.equal(sale.change_usd, 2.50);
  assert.equal((await read(request('/sales'))).length, 1);
  assert.equal(await stock(), 8.5);
  await read(request(`/products/${product.id}`, 'PUT', {
    code: product.code, name: 'Renamed silk', price: 45, stock: product.stock,
  }));
  assert.equal(await stock(), 8.5);
  const invoice = await read(request(`/sales/${sale.id}`));
  const returnPath = `/sales/${sale.id}/returns`;
  const returnItem = (quantity) => ({ items: [{ sale_line_id: invoice.items[0].saleLineId, quantity }] });
  assert.equal((await request(returnPath, 'POST', returnItem(0.5))).status, 400);
  const refund = await read(request(returnPath, 'POST', returnItem(0.5), { 'Idempotency-Key': randomUUID() }));
  assert.equal(refund.total_refund, 22.50);
  assert.equal(await stock(), 9);

  const attempts = await Promise.all(Array.from({ length: 3 }, () => request(returnPath, 'POST', returnItem(1), { 'Idempotency-Key': randomUUID() })));
  assert.deepEqual(attempts.map(res => res.status).sort(), [201, 400, 400]);
  assert.equal(await stock(), 10);
  assert.equal((await read(request(`/sales/${sale.id}`))).returned_total, 67.50);

  const adjustment = await read(request('/adjustments', 'POST', { product_id: product.id, type: 'addition', quantity: 0.25 }));
  assert.equal(await stock(), 10.25);
  await read(request(`/adjustments/${adjustment.id}/reverse`, 'POST'));
  assert.equal((await request(`/adjustments/${adjustment.id}/reverse`, 'POST')).status, 409);
  assert.equal(await stock(), 10);
  await read(request(`/sales/${sale.id}/print-request`, 'POST'));
  const report = await read(request('/reports/export/sales', 'POST'));
  assert.ok(report.csv_content.includes(sale.reference_no));
  assert.equal(await read(request(`/reports/exports/${report.id}/download`)), report.csv_content);

  const groups = await read(request('/groups'));
  const cashierGroup = groups.find(group => group.code === 'CASHIER');
  const auditorGroup = groups.find(group => group.code === 'AUDITOR');
  assert.equal((await request(`/groups/${cashierGroup.id}`, 'DELETE')).status, 409);
  const unusedGroup = await read(request('/groups', 'POST', { name: 'Unused test role' }));
  await read(request(`/groups/${unusedGroup.id}`, 'DELETE'));
  assert.ok(!(await read(request('/groups'))).some(group => group.id === unusedGroup.id));
  const staff = await read(request('/users', 'POST', {
    group_id: cashierGroup.id, name: 'Test cashier', username: 'test_cashier',
    email: 'test-cashier@example.com', password,
  }));
  const staffLogin = await request('/auth/login', 'POST', { username: staff.username, password });
  await read(staffLogin);
  const staffCookie = staffLogin.headers.get('set-cookie').split(';')[0];
  // Task 3 & 6: Recursive cashier financial privacy check (no cost, margin, margin_percentage, gross_profit, cogs)
  const assertNoPrivateFinancialFields = (val, path = 'root') => {
    if (!val || typeof val !== 'object') return;
    if (Array.isArray(val)) {
      val.forEach((item, idx) => assertNoPrivateFinancialFields(item, `${path}[${idx}]`));
      return;
    }
    for (const key of Object.keys(val)) {
      assert.equal(
        ['cost', 'margin', 'margin_percentage', 'gross_profit', 'cogs'].includes(key),
        false,
        `Prohibited financial key "${key}" leaked to CASHIER at ${path}.${key}`,
      );
      assertNoPrivateFinancialFields(val[key], `${path}.${key}`);
    }
  };
  const cashierProducts = await read(request('/products', 'GET', undefined, { Cookie: staffCookie }));
  assertNoPrivateFinancialFields(cashierProducts, 'products');
  const cashierProdDetail = await read(request(`/products/${product.id}`, 'GET', undefined, { Cookie: staffCookie }));
  assertNoPrivateFinancialFields(cashierProdDetail, 'productDetail');
  const cashierDashboard = await read(request('/reports/dashboard', 'GET', undefined, { Cookie: staffCookie }));
  assertNoPrivateFinancialFields(cashierDashboard, 'dashboard');
  assert.equal((await request('/reports/export/sales', 'POST', undefined, { Cookie: staffCookie })).status, 403);
  assert.equal((await request('/reports/exports', 'GET', undefined, { Cookie: staffCookie })).status, 403);
  assert.equal((await request('/settings/exchange-rate', 'PUT', { exchange_rate: 4200 }, { Cookie: staffCookie })).status, 403);
  const otherCashierSale = await read(request('/sales', 'POST', { ...payload, order_type: 'tailoring' }, { ...headers, Cookie: staffCookie }));
  assertNoPrivateFinancialFields(otherCashierSale, 'createSale');
  const cashierSaleLookup = await read(request(`/sales/lookup/${otherCashierSale.reference_no}`, 'GET', undefined, { Cookie: staffCookie }));
  assertNoPrivateFinancialFields(cashierSaleLookup, 'lookupSale');
  const cashierFulfillment = await read(request(`/sales/${otherCashierSale.id}/fulfillment`, 'PATCH', { fulfillment_status: 'ready' }, { Cookie: staffCookie }));
  assertNoPrivateFinancialFields(cashierFulfillment, 'updateFulfillment');
  assert.notEqual(otherCashierSale.id, sale.id);
  assert.equal((await read(request('/sales', 'POST', { ...payload, order_type: 'tailoring' }, { ...headers, Cookie: staffCookie }))).id, otherCashierSale.id);
  // Cashier sales isolation: second cashier cannot see or access first cashier's sales
  const cashierB = await read(request('/users', 'POST', {
    group_id: cashierGroup.id, name: 'Test cashier B', username: 'test_cashier_b',
    email: 'test-cashier-b@example.com', password,
  }));
  const cashierBLogin = await request('/auth/login', 'POST', { username: cashierB.username, password });
  await read(cashierBLogin);
  const cashierBCookie = cashierBLogin.headers.get('set-cookie').split(';')[0];
  assert.equal((await read(request('/sales', 'GET', undefined, { Cookie: cashierBCookie }))).length, 0);
  assert.equal((await request(`/sales/${otherCashierSale.id}`, 'GET', undefined, { Cookie: cashierBCookie })).status, 403);
  assert.equal((await request(`/sales/lookup/${otherCashierSale.reference_no}`, 'GET', undefined, { Cookie: cashierBCookie })).status, 403);
  assert.equal((await request(`/sales/${otherCashierSale.id}/print-request`, 'POST', undefined, { Cookie: cashierBCookie })).status, 403);
  const cashierBDash = await read(request('/reports/dashboard', 'GET', undefined, { Cookie: cashierBCookie }));
  assert.equal(cashierBDash.revenue, 0);
  assert.equal(cashierBDash.recent_sales.length, 0);

  // Task 5: Admin-approved refund workflow for cashiers
  assert.equal((await request(`/sales/${otherCashierSale.id}/returns`, 'POST', {
    items: [{ sale_line_id: otherCashierSale.items[0].saleLineId, quantity: 0.5 }],
  }, { 'Idempotency-Key': randomUUID(), Cookie: staffCookie })).status, 403);

  const reqKey = { 'Idempotency-Key': randomUUID(), Cookie: staffCookie };
  const refReq = await read(request(`/sales/${otherCashierSale.id}/refund-requests`, 'POST', {
    items: [{ sale_line_id: otherCashierSale.items[0].saleLineId, quantity: 0.5 }],
    reason: 'Cashier requested return',
  }, reqKey));
  assert.equal(refReq.status, 'PENDING_APPROVAL');
  assert.equal(refReq.authorized_amount, 22.50);
  // Cashier cannot approve their own refund request
  assert.equal((await request(`/refund-requests/${refReq.id}/approve`, 'POST', undefined, { Cookie: staffCookie })).status, 403);
  // Admin approves
  const approvedReq = await read(request(`/refund-requests/${refReq.id}/approve`, 'POST'));
  assert.equal(approvedReq.status, 'APPROVED');
  // Cashier executes approved refund idempotently
  const execKey = { 'Idempotency-Key': randomUUID(), Cookie: staffCookie };
  const exec1 = await read(request(`/refund-requests/${refReq.id}/execute`, 'POST', undefined, execKey));
  const exec2 = await read(request(`/refund-requests/${refReq.id}/execute`, 'POST', undefined, execKey));
  assert.equal(exec1.return_id, exec2.return_id);
  assert.equal(exec1.total_refund, 22.50);
  // Approval cannot be consumed twice with a new key
  assert.equal((await request(`/refund-requests/${refReq.id}/execute`, 'POST', undefined, { 'Idempotency-Key': randomUUID(), Cookie: staffCookie })).status, 409);

  // Rejected refund request cannot be executed and does not affect stock/totals
  const rejReq = await read(request(`/sales/${otherCashierSale.id}/refund-requests`, 'POST', {
    items: [{ sale_line_id: otherCashierSale.items[0].saleLineId, quantity: 0.5 }],
    reason: 'To be rejected',
  }, { 'Idempotency-Key': randomUUID(), Cookie: staffCookie }));
  const rejected = await read(request(`/refund-requests/${rejReq.id}/reject`, 'POST', { reason: 'Not eligible' }));
  assert.equal(rejected.status, 'REJECTED');
  assert.equal((await request(`/refund-requests/${rejReq.id}/execute`, 'POST', undefined, { 'Idempotency-Key': randomUUID(), Cookie: staffCookie })).status, 409);

  const updatedStaff = await read(request(`/users/${staff.id}`, 'PUT', { group_id: auditorGroup.id }));
  assert.equal(updatedStaff.role, 'AUDITOR');
  assert.equal((await request('/auth/me', 'GET', undefined, { Cookie: staffCookie })).status, 401);
  const freshLoginRes = await request('/auth/login', 'POST', { username: staff.username, password });
  const auditorCookie = freshLoginRes.headers.get('set-cookie').split(';')[0];
  const freshLogin = await read(freshLoginRes);
  assert.equal(freshLogin.user.role, 'AUDITOR');

  // Exercise upgrading a database whose last invoice came from the old numbering scheme.
  const fixtures = new Client({ ...connection, database });
  await fixtures.connect();
  try {
    const { rows } = await fixtures.query(
      'SELECT s.id FROM user_sessions s JOIN users u ON s.user_id = u.id WHERE u.username = $1',
      [env.ADMIN_USERNAME],
    );
    const token = cookie.slice(cookie.indexOf('=') + 1);
    assert.equal(rows[0].id, createHash('sha256').update(token).digest('hex'));
    assert.notEqual(rows[0].id, token);
    const movements = await fixtures.query(
      'SELECT movement_type, SUM(quantity) AS quantity FROM stock_movements WHERE product_id = $1 GROUP BY movement_type',
      [product.id],
    );
    const moved = Object.fromEntries(movements.rows.map(row => [row.movement_type, Number(row.quantity)]));
    assert.equal(moved.sale, -3);
    assert.equal(moved.return, 2);
    assert.equal(moved.adjustment_addition + moved.adjustment_reversal, 0);
    await fixtures.query('UPDATE sales SET reference_no = $1, created_at = $2 WHERE id = $3', [
      'PK-90000', '2024-12-07T18:00:00Z', sale.id,
    ]);
    await fixtures.query('UPDATE sale_returns SET created_at = $1 WHERE sale_id = $2', [
      '2024-12-08T18:00:00Z', sale.id,
    ]);
    await fixtures.query(`
      CREATE FUNCTION reject_test_import() RETURNS trigger LANGUAGE plpgsql AS $fn$
      BEGIN
        IF NEW.code = 'TEST-REJECT-IMPORT' THEN RAISE EXCEPTION 'forced test failure'; END IF;
        RETURN NEW;
      END $fn$;
      CREATE TRIGGER reject_test_import BEFORE INSERT ON products
        FOR EACH ROW EXECUTE FUNCTION reject_test_import();
    `);
    await fixtures.query("DELETE FROM migrations WHERE name = 'CreateSalesReferenceSequence1700000000002'");
    await fixtures.query('DROP SEQUENCE sales_reference_seq');
  } finally {
    await fixtures.end();
  }
  migrate('migration:run');

  const localDay = 'from=2024-12-08&to=2024-12-08';
  assert.equal((await read(request(`/sales?${localDay}`)))[0].reference_no, 'PK-90000');
  const localExport = await read(request(`/reports/export/sales?${localDay}`, 'POST'));
  assert.ok(localExport.csv_content.includes('PK-90000'));
  assert.ok(localExport.csv_content.includes(`"'+855 Test Customer"`));
  const dashboardSaleDay = await read(request(`/reports/dashboard?${localDay}`));
  assert.equal(dashboardSaleDay.revenue, 67.50);
  assert.equal(dashboardSaleDay.refunds, 0);
  const dashboardRefundDay = await read(request('/reports/dashboard?from=2024-12-09&to=2024-12-09'));
  assert.equal(dashboardRefundDay.refunds, 67.50);
  const refundExport = await read(request('/reports/export/sales?from=2024-12-09&to=2024-12-09', 'POST'));
  const refundRows = parse(refundExport.csv_content, { columns: true });
  assert.equal(refundRows.length, 2);
  assert.ok(refundRows.every(row => row.Event === 'Refund'));
  assert.equal(refundRows.reduce((sum, row) => sum + Number(row['Refunded USD']), 0), dashboardRefundDay.refunds);

  const stockBeforeImport = await stock();
  await read(request('/products/import/apply', 'POST', { csv: 'code,name,price\nTEST-SILK,"Silk, Blue",45' }));
  const imported = await read(request(`/products/${product.id}`));
  assert.equal(imported.name, 'Silk, Blue');
  assert.equal(imported.stock, stockBeforeImport);
  const failedImport = await request('/products/import/apply', 'POST', {
    csv: 'code,name,price\nTEST-IMPORT-FIRST,First,1\nTEST-REJECT-IMPORT,Second,1',
  });
  assert.equal(failedImport.ok, false);
  assert.ok(!(await read(request('/products'))).some(item => item.code === 'TEST-IMPORT-FIRST'));

  const products = await Promise.all(['A', 'B', 'C'].map(suffix => read(request('/products', 'POST', {
    code: `TEST-CHECKOUT-${suffix}`, name: 'Test fabric', price: 10, stock: 2, unit: 'm',
  }))));
  const concurrentSales = await Promise.all(products.map(item => read(request('/sales', 'POST', {
    items: [{ product_id: item.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: 10,
  }))));
  assert.deepEqual(
    concurrentSales.map(order => order.reference_no).sort(),
    ['PK-90001', 'PK-90002', 'PK-90003'],
  );
  const simultaneousAdjustments = await Promise.all(products.map(item => read(request('/adjustments', 'POST', {
    product_id: item.id, type: 'addition', quantity: 0.0001,
  }))));
  assert.equal(new Set(simultaneousAdjustments.map(adjustment => adjustment.reference_no)).size, 3);
  assert.ok(simultaneousAdjustments.every(adjustment => adjustment.quantity === 0.0001));

  const smallProducts = await Promise.all([1, 2, 3].map(number => read(request('/products', 'POST', {
    code: `ROUNDING-${number}`, name: 'Rounding fixture', price: 0.335, stock: 2,
  }))));
  const roundingSale = await read(request('/sales', 'POST', {
    items: smallProducts.map(item => ({ product_id: item.id, quantity: 1 })),
    cash_tendered_usd: 1.01,
  }));
  const roundingReturn = await read(request(`/sales/${roundingSale.id}/returns`, 'POST', {
    items: roundingSale.items.map(item => ({ sale_line_id: item.saleLineId, quantity: 1 })),
  }, { 'Idempotency-Key': randomUUID() }));
  assert.equal(roundingSale.total, 1.01);
  assert.equal(roundingReturn.total_refund, roundingSale.total);

  const penny = await read(request('/products', 'POST', { code: 'PENNY', name: 'Penny fixture', price: 0.01, stock: 2 }));
  const discountedSale = await read(request('/sales', 'POST', {
    items: [{ product_id: penny.id, quantity: 1 }, { product_id: penny.id, quantity: 1 }],
    global_discount: 50,
    cash_tendered_usd: 0.01,
  }));
  assert.equal(discountedSale.total, 0.01);
  discountedSale.items.forEach(item => assert.equal(item.net_line_total, 0.01 - item.order_discount_allocated));

  const remnant = await read(request('/products', 'POST', { code: 'REMNANT', name: 'Remnant', price: 0.005, stock: 6 }));
  const remnantSale = await read(request('/sales', 'POST', { items: [{ product_id: remnant.id, quantity: 6 }], cash_tendered_usd: 0.03 }));
  const remnantPath = `/sales/${remnantSale.id}/returns`;
  const remnantLine = { sale_line_id: remnantSale.items[0].saleLineId, quantity: 1 };
  assert.equal((await request(remnantPath, 'POST', { items: [remnantLine, remnantLine] })).status, 400);
  for (let index = 0; index < 6; index++) {
    const result = await read(request(remnantPath, 'POST', { items: [remnantLine] }, { 'Idempotency-Key': randomUUID() }));
    assert.ok(result.total_refund >= 0);
    assert.ok(result.sale.returned_total <= remnantSale.total);
  }
  assert.equal((await read(request(`/sales/${remnantSale.id}`))).returned_total, remnantSale.total);
  assert.equal((await read(request(`/products/${remnant.id}`))).stock, 6);

  const changedPrice = await request('/sales', 'POST', {
    items: [{ product_id: smallProducts[0].id, quantity: 1 }],
    payment_method: 'khqr', khqr_confirmed: true, expected_total_usd: 0.30,
  });
  assert.equal(changedPrice.status, 409);
  assert.equal((await read(request(`/products/${smallProducts[0].id}`))).stock, 2);
  const khqrKey = { 'Idempotency-Key': randomUUID() };
  const confirmedPayment = {
    items: [{ product_id: smallProducts[0].id, quantity: 1 }], payment_method: 'khqr', khqr_confirmed: true, expected_total_usd: 0.34,
  };
  const khqr = await read(request('/sales', 'POST', confirmedPayment, khqrKey));
  assert.equal(khqr.amount_paid, 0.34);
  assert.equal(khqr.khqr_confirmed, true);
  assert.equal((await read(request('/sales', 'POST', confirmedPayment, khqrKey))).id, khqr.id);
  // P0.1: Reusing checkout key with a different payload must return 409 Conflict
  assert.equal((await request('/sales', 'POST', { ...confirmedPayment, customer_name: 'Changed' }, khqrKey)).status, 409);

  // Task 1 & 2: Fixed 4100 exchange rate and exact KHR/USD cash settlement
  assert.equal((await request('/settings/exchange-rate', 'PUT', { exchange_rate: 4200 })).status, 403);
  assert.equal((await request('/settings/exchange-rate', 'PUT', { exchange_rate: 4200 }, { Cookie: auditorCookie })).status, 403);
  const p10 = await read(request('/products', 'POST', { code: 'P0-SILK', name: 'P0 Silk', price: 10, stock: 20, unit: 'm' }));
  const pCent = await read(request('/products', 'POST', { code: 'P0-CENT', name: 'Cent Item', price: 0.01, stock: 200, unit: 'm' }));
  assert.equal((await request('/sales', 'POST', { items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash' })).status, 400);
  assert.equal((await request('/sales', 'POST', { items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_khr: 40999 })).status, 400);
  assert.equal((await request('/sales', 'POST', { items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: -1 })).status, 400);
  assert.equal((await request('/sales', 'POST', { items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: 10, exchange_rate: 4050 })).status, 409);

  // Reject non-100-riel multiples (41.5, 40999, 41050) and $0.01 KHR-only free sale
  assert.equal((await request('/sales', 'POST', { items: [{ product_id: pCent.id, quantity: 1 }], payment_method: 'cash', cash_tendered_khr: 41.5 })).status, 400);
  assert.equal((await request('/sales', 'POST', { items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_khr: 40999 })).status, 400);
  assert.equal((await request('/sales', 'POST', { items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_khr: 41050 })).status, 400);
  assert.equal((await request('/sales', 'POST', { items: [{ product_id: pCent.id, quantity: 1 }], payment_method: 'cash', cash_tendered_khr: 100 })).status, 400);
  // $0.01 paid in USD, $0.16 -> 700 KHR (with full KHR refund reconciliation), $0.99 -> 4100 KHR
  assert.equal((await read(request('/sales', 'POST', { items: [{ product_id: pCent.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: 0.01 }))).change_usd, 0);
  const khr016Sale = await read(request('/sales', 'POST', {
    items: [{ product_id: pCent.id, quantity: 16 }], payment_method: 'cash', cash_tendered_khr: 700,
  }, { Cookie: cashierBCookie }));
  assert.equal(khr016Sale.total, 0.16);
  assert.equal(khr016Sale.totalKHR, 700);
  assert.equal(khr016Sale.settlement_currency, 'KHR');
  assert.equal(khr016Sale.payable_amount, 700);
  assert.equal(khr016Sale.khr_rounding_adjustment, 44);
  const khr016Req = await read(request(`/sales/${khr016Sale.id}/refund-requests`, 'POST', {
    items: [{ sale_line_id: khr016Sale.items[0].saleLineId, quantity: 16 }],
  }, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }));
  assert.equal(khr016Req.payout_currency, 'KHR');
  assert.equal(khr016Req.authorized_payout_amount, 700);
  assert.equal(khr016Req.refund_rounding_adjustment, 44);
  const khr016Approved = await read(request(`/refund-requests/${khr016Req.id}/approve`, 'POST'));
  assert.equal(khr016Approved.payout_currency, 'KHR');
  assert.equal(khr016Approved.authorized_payout_amount, 700);
  const khr016Exec = await read(request(`/refund-requests/${khr016Req.id}/execute`, 'POST', undefined, {
    'Idempotency-Key': randomUUID(), Cookie: cashierBCookie,
  }));
  assert.equal(khr016Exec.total_refund, 0.16);
  assert.equal(khr016Exec.payout_currency, 'KHR');
  assert.equal(khr016Exec.payout_amount, 700);
  assert.equal(khr016Exec.refund_rounding_adjustment, 44);
  assert.equal((await read(request('/sales', 'POST', { items: [{ product_id: pCent.id, quantity: 99 }], payment_method: 'cash', cash_tendered_khr: 4100 }))).totalKHR, 4100);

  // Reports & CSV export must expose currency-safe settlement and rounding adjustments
  // Sale with USD change from KHR tender -> USD settlement rounding adjustment must stay in USD column, not KHR
  const usdAdjSale = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 1 }],
    payment_method: 'cash',
    cash_tendered_khr: 41100,
    change_currency: 'USD',
  }));
  assert.equal(usdAdjSale.change_currency, 'USD');
  assert.equal(usdAdjSale.settlement_rounding_adjustment_currency, 'USD');
  assert.equal(usdAdjSale.settlement_rounding_adjustment_khr, 0);
  assert.ok(usdAdjSale.settlement_rounding_adjustment_usd < 0);

  const reportDashboard = await read(request('/reports/dashboard'));
  assert.equal(typeof reportDashboard.khr_invoice_rounding_adjustment, 'number');
  assert.equal(typeof reportDashboard.settlement_rounding_adjustment_usd, 'number');
  assert.equal(typeof reportDashboard.settlement_rounding_adjustment_khr, 'number');
  assert.equal(typeof reportDashboard.refund_rounding_adjustment_usd, 'number');
  assert.equal(typeof reportDashboard.refund_rounding_adjustment_khr, 'number');
  assert.ok(reportDashboard.settlement_rounding_adjustment_usd < 0);
  assert.ok(reportDashboard.refund_rounding_adjustment_khr >= 44);
  assert.ok(reportDashboard.settlement_summary.khr_settled_total >= 4800);
  const reportCsvExport = await read(request('/reports/export/sales', 'POST'));
  assert.match(reportCsvExport.csv_content, /Invoice Status,Replaces Sale ID,Replaced By Sale ID,Transferred Payment USD,Additional Payment USD,Settlement Currency,Payable Amount,Total USD,Refunded USD,Net USD,Payout Currency,Payout Amount,Invoice Rounding Adj KHR,Settlement Rounding Adj USD,Settlement Rounding Adj KHR,Refund Rounding Adj USD,Refund Rounding Adj KHR/);
  assert.match(reportCsvExport.csv_content, /KHR,700,0\.00,0\.0000,0\.0000,0\.0000,44\.0000,refund/);
  // Ensure the USD settlement adjustment row puts non-zero value in USD column and 0.0000 in KHR column
  const usdAdjRow = reportCsvExport.csv_content.split('\n').find(line => line.startsWith(usdAdjSale.reference_no + ','));
  assert.ok(usdAdjRow, 'Expected USD-change sale row in CSV export');
  const usdAdjCols = parse(usdAdjRow)[0];
  assert.equal(usdAdjCols[17], '-0.0044');
  assert.equal(usdAdjCols[18], '0.0000');

  // Task 1 & 2: Cross-currency refund integrity (Scenarios A, B, C, E, F, G)
  // Scenario A: $20 settled in 82,000 KHR -> 1st refund $10 USD -> final refund KHR must be 41,000 KHR (NOT 82,000)
  const saleA = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 2 }], payment_method: 'cash', cash_tendered_khr: 82000,
  }, { Cookie: cashierBCookie }));
  const reqA1 = await read(request(`/sales/${saleA.id}/refund-requests`, 'POST', {
    items: [{ sale_line_id: saleA.items[0].saleLineId, quantity: 1 }], payout_currency: 'USD',
  }, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }));
  await read(request(`/refund-requests/${reqA1.id}/approve`, 'POST'));
  const execA1 = await read(request(`/refund-requests/${reqA1.id}/execute`, 'POST', undefined, {
    'Idempotency-Key': randomUUID(), Cookie: cashierBCookie,
  }));
  assert.equal(execA1.payout_currency, 'USD');
  assert.equal(execA1.payout_amount, 10);
  const reqA2 = await read(request(`/sales/${saleA.id}/refund-requests`, 'POST', {
    items: [{ sale_line_id: saleA.items[0].saleLineId, quantity: 1 }], payout_currency: 'KHR',
  }, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }));
  assert.equal(reqA2.authorized_payout_amount, 41000);
  assert.equal(reqA2.refund_rounding_adjustment, 0);
  await read(request(`/refund-requests/${reqA2.id}/approve`, 'POST'));
  const execA2Key = randomUUID();
  const execA2 = await read(request(`/refund-requests/${reqA2.id}/execute`, 'POST', undefined, {
    'Idempotency-Key': execA2Key, Cookie: cashierBCookie,
  }));
  assert.equal(execA2.payout_currency, 'KHR');
  assert.equal(execA2.payout_amount, 41000);
  assert.equal(execA2.refund_rounding_adjustment, 0);
  // Scenario G: Replay approved KHR refund execution with same Idempotency-Key
  const execA2Replay = await read(request(`/refund-requests/${reqA2.id}/execute`, 'POST', undefined, {
    'Idempotency-Key': execA2Key, Cookie: cashierBCookie,
  }));
  assert.equal(execA2Replay.return_id, execA2.return_id);
  assert.equal(execA2Replay.payout_amount, 41000);

  // Scenario B: $20 settled in 82,000 KHR -> 1st refund 41,000 KHR -> final refund $10 USD
  const saleB = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 2 }], payment_method: 'cash', cash_tendered_khr: 82000,
  }));
  const retB1 = await read(request(`/sales/${saleB.id}/returns`, 'POST', {
    items: [{ sale_line_id: saleB.items[0].saleLineId, quantity: 1 }], payout_currency: 'KHR',
  }, { 'Idempotency-Key': randomUUID() }));
  assert.equal(retB1.payout_currency, 'KHR');
  assert.equal(retB1.payout_amount, 41000);
  const retB2 = await read(request(`/sales/${saleB.id}/returns`, 'POST', {
    items: [{ sale_line_id: saleB.items[0].saleLineId, quantity: 1 }], payout_currency: 'USD',
  }, { 'Idempotency-Key': randomUUID() }));
  assert.equal(retB2.payout_currency, 'USD');
  assert.equal(retB2.payout_amount, 10);

  // Scenario C: $20 settled in $20 USD -> 1st refund $10 USD -> final refund 41,000 KHR
  const saleC = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 2 }], payment_method: 'cash', cash_tendered_usd: 20,
  }));
  const retC1 = await read(request(`/sales/${saleC.id}/returns`, 'POST', {
    items: [{ sale_line_id: saleC.items[0].saleLineId, quantity: 1 }], payout_currency: 'USD',
  }, { 'Idempotency-Key': randomUUID() }));
  assert.equal(retC1.payout_amount, 10);
  const retC2 = await read(request(`/sales/${saleC.id}/returns`, 'POST', {
    items: [{ sale_line_id: saleC.items[0].saleLineId, quantity: 1 }], payout_currency: 'KHR',
  }, { 'Idempotency-Key': randomUUID() }));
  assert.equal(retC2.payout_currency, 'KHR');
  assert.equal(retC2.payout_amount, 41000);

  // Scenario E: Alternating USD/KHR partial refunds on $30 / 123,000 KHR sale
  const saleE = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 3 }], payment_method: 'cash', cash_tendered_khr: 123000,
  }));
  const retE1 = await read(request(`/sales/${saleE.id}/returns`, 'POST', {
    items: [{ sale_line_id: saleE.items[0].saleLineId, quantity: 1 }], payout_currency: 'USD',
  }, { 'Idempotency-Key': randomUUID() }));
  const retE2 = await read(request(`/sales/${saleE.id}/returns`, 'POST', {
    items: [{ sale_line_id: saleE.items[0].saleLineId, quantity: 1 }], payout_currency: 'KHR',
  }, { 'Idempotency-Key': randomUUID() }));
  const retE3 = await read(request(`/sales/${saleE.id}/returns`, 'POST', {
    items: [{ sale_line_id: saleE.items[0].saleLineId, quantity: 1 }], payout_currency: 'KHR',
  }, { 'Idempotency-Key': randomUUID() }));
  assert.equal(retE1.payout_amount * 4100 + retE2.payout_amount + retE3.payout_amount, 123000);

  // Scenario F: Concurrent approved refund requests competing for the same remaining balance
  const saleF = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_khr: 41000,
  }, { Cookie: cashierBCookie }));
  const reqF1 = await read(request(`/sales/${saleF.id}/refund-requests`, 'POST', {
    items: [{ sale_line_id: saleF.items[0].saleLineId, quantity: 1 }], payout_currency: 'KHR',
  }, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }));
  const reqF2 = await read(request(`/sales/${saleF.id}/refund-requests`, 'POST', {
    items: [{ sale_line_id: saleF.items[0].saleLineId, quantity: 1 }], payout_currency: 'USD',
  }, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }));
  await read(request(`/refund-requests/${reqF1.id}/approve`, 'POST'));
  await read(request(`/refund-requests/${reqF2.id}/approve`, 'POST'));
  const concurrentExecs = await Promise.all([
    request(`/refund-requests/${reqF1.id}/execute`, 'POST', undefined, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }),
    request(`/refund-requests/${reqF2.id}/execute`, 'POST', undefined, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }),
  ]);
  assert.equal(concurrentExecs.filter(r => r.status === 201).length, 1);
  assert.equal(concurrentExecs.filter(r => r.status >= 400).length, 1);

  // Zero-total (100% discount) cash sale
  const zeroSale = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 1, discount: 100 }], payment_method: 'cash',
  }));
  assert.equal(zeroSale.total, 0);
  assert.equal(zeroSale.change_usd, 0);

  // $10 paid with $20 (USD $10 change or KHR 41000), $67.50 paid with $70 (KHR 10300 change)
  const overpaidSale = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: 12, change_currency: 'USD',
  }));
  assert.equal(overpaidSale.change_usd, 2);
  assert.equal(overpaidSale.change_khr, 0);
  const overpaidKhrChange = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: 20, change_currency: 'KHR',
  }));
  assert.equal(overpaidKhrChange.change_usd, 0);
  assert.equal(overpaidKhrChange.change_khr, 41000);
  const silk70KhrChange = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 6.75 }], payment_method: 'cash', cash_tendered_usd: 70, change_currency: 'KHR',
  }));
  assert.equal(silk70KhrChange.total, 67.50);
  assert.equal(silk70KhrChange.totalKHR, 276800);
  assert.equal(silk70KhrChange.change_khr, 10300);

  // $10 paid with 82,000 KHR (USD vs KHR change)
  const khr82kUsd = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_khr: 82000, change_currency: 'USD',
  }));
  assert.equal(khr82kUsd.change_usd, 10);
  const khr82kKhr = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_khr: 82000, change_currency: 'KHR',
  }));
  assert.equal(khr82kKhr.change_khr, 41000);

  // P0 Task 4: Stale refund approval ($10 / 3 units -> two $3.33 requests -> 2nd becomes STALE -> admin reauthorizes at $3.34)
  const pThird = await read(request('/products', 'POST', { code: 'P0-THIRD', name: 'Third', price: 10, stock: 10, unit: 'm' }));
  const thirdSale = await read(request('/sales', 'POST', {
    items: [{ product_id: pThird.id, quantity: 3 }], global_discount: 20, global_discount_type: 'fixed',
    payment_method: 'cash', cash_tendered_usd: 10,
  }, { Cookie: cashierBCookie }));
  assert.equal(thirdSale.total, 10);
  const reqA = await read(request(`/sales/${thirdSale.id}/refund-requests`, 'POST', {
    items: [{ sale_line_id: thirdSale.items[0].saleLineId, quantity: 1 }],
  }, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }));
  const reqB = await read(request(`/sales/${thirdSale.id}/refund-requests`, 'POST', {
    items: [{ sale_line_id: thirdSale.items[0].saleLineId, quantity: 1 }],
  }, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }));
  assert.equal(reqA.authorized_amount, 3.34);
  assert.equal(reqB.authorized_amount, 3.34);
  await read(request(`/refund-requests/${reqA.id}/approve`, 'POST'));
  await read(request(`/refund-requests/${reqB.id}/approve`, 'POST'));
  const execA = await read(request(`/refund-requests/${reqA.id}/execute`, 'POST', undefined, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }));
  assert.equal(execA.total_refund, 3.34);
  assert.equal((await request(`/refund-requests/${reqB.id}/execute`, 'POST', undefined, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie })).status, 409);
  const reauthB = await read(request(`/refund-requests/${reqB.id}/approve`, 'POST'));
  assert.equal(reauthB.status, 'APPROVED');
  assert.equal(reauthB.authorized_amount, 3.33);
  const execB = await read(request(`/refund-requests/${reqB.id}/execute`, 'POST', undefined, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }));
  assert.equal(execB.total_refund, 3.33);

  // $10 paid with 41,000 KHR
  const khrOnlySale = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_khr: 41000,
  }));
  assert.equal(khrOnlySale.cash_tendered_usd, 0);
  assert.equal(khrOnlySale.cash_tendered_khr, 41000);
  assert.equal(khrOnlySale.change_usd, 0);

  // $10 paid with $5 + 20,500 KHR, and $20 paid with $5 + 61,500 KHR
  const exactMixed = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: 5, cash_tendered_khr: 20500,
  }));
  assert.equal(exactMixed.change_usd, 0);
  const mixedSale = await read(request('/sales', 'POST', {
    items: [{ product_id: p10.id, quantity: 2 }], payment_method: 'cash', cash_tendered_usd: 5, cash_tendered_khr: 61500,
  }));
  assert.equal(mixedSale.change_usd, 0);

  // P0.2: Refund idempotency (5 identical requests => 1 refund; different payload => 409; new key => 2nd refund)
  const retKey = { 'Idempotency-Key': randomUUID() };
  const retBody = { items: [{ sale_line_id: mixedSale.items[0].saleLineId, quantity: 1 }] };
  const retReplays = await Promise.all(Array.from({ length: 5 }, () => read(request(`/sales/${mixedSale.id}/returns`, 'POST', retBody, retKey))));
  assert.equal(new Set(retReplays.map(r => r.return_id)).size, 1);
  assert.equal((await read(request(`/sales/${mixedSale.id}`))).returned_total, 10);
  assert.equal((await request(`/sales/${mixedSale.id}/returns`, 'POST', { items: [{ sale_line_id: mixedSale.items[0].saleLineId, quantity: 0.5 }] }, retKey)).status, 409);
  const secondRet = await read(request(`/sales/${mixedSale.id}/returns`, 'POST', retBody, { 'Idempotency-Key': randomUUID() }));
  assert.equal(secondRet.total_refund, 10);
  assert.equal((await read(request(`/sales/${mixedSale.id}`))).returned_total, 20);

  const service = await read(request('/products', 'POST', { code: 'TAILORING', name: 'Tailoring', price: 25, is_service: 1 }));
  const tailoring = await read(request('/sales', 'POST', {
    items: [{ product_id: service.id, quantity: 1 }],
    order_type: 'tailoring', payment_method: 'cash', cash_tendered_usd: 25,
  }));
  assert.equal(tailoring.fulfillment_status, 'pending');
  const handedOver = await read(request(`/sales/${tailoring.id}/fulfillment`, 'PATCH', {
    fulfillment_status: 'delivered',
  }));
  assert.equal(handedOver.amount_paid, tailoring.amount_paid);
  assert.equal(handedOver.fulfillment_status, 'delivered');
  assert.equal((await read(request(`/products/${service.id}`))).stock, 0);
  assert.equal((await request('/sales?from=not-a-date')).status, 400);

  // Revised G4: USD ROUND_UP checkout (1.121 -> 1.13, 10.991 -> 11.00)
  const pRoundUp = await read(request('/products', 'POST', { code: 'ROUNDUP-1', name: 'RoundUp Silk', price: 1.121, stock: 10, unit: 'm' }));
  const roundUpSale = await read(request('/sales', 'POST', {
    items: [{ product_id: pRoundUp.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: 1.13,
  }));
  assert.equal(roundUpSale.total, 1.13);
  assert.equal(roundUpSale.invoice_status, 'NEW');

  // Revised G2: Cashier-authorized Item Return & Exchange (no admin approval, no cash refunds)
  const pEx50 = await read(request('/products', 'POST', { code: 'EX-50', name: 'Silk $50', price: 50, stock: 5, unit: 'm' }));
  const pEx60 = await read(request('/products', 'POST', { code: 'EX-60', name: 'Silk $60', price: 60, stock: 5, unit: 'm' }));
  const pEx40 = await read(request('/products', 'POST', { code: 'EX-40', name: 'Silk $40', price: 40, stock: 5, unit: 'm' }));

  // Cashier B sells $50 item
  const origExSale = await read(request('/sales', 'POST', {
    items: [{ product_id: pEx50.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: 50,
  }, { Cookie: cashierBCookie }));
  assert.equal(origExSale.invoice_status, 'NEW');
  assert.equal((await read(request(`/products/${pEx50.id}`))).stock, 4);

  // Another active cashier cannot exchange Cashier B's sale (403 own-sales isolation)
  const cashierC = await read(request('/users', 'POST', {
    group_id: cashierGroup.id, name: 'Test cashier C', username: 'test_cashier_c',
    email: 'test-cashier-c@example.com', password,
  }));
  const cashierCLogin = await request('/auth/login', 'POST', { username: cashierC.username, password });
  await read(cashierCLogin);
  const cashierCCookie = cashierCLogin.headers.get('set-cookie').split(';')[0];
  assert.equal((await request(`/sales/${origExSale.id}/exchange`, 'POST', {
    items: [{ product_id: pEx60.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: 10,
  }, { 'Idempotency-Key': randomUUID(), Cookie: cashierCCookie })).status, 403);

  // Lower-value replacement ($40 < $50) must be rejected (400, no cash refund, stock unchanged)
  assert.equal((await request(`/sales/${origExSale.id}/exchange`, 'POST', {
    items: [{ product_id: pEx40.id, quantity: 1 }], reason: 'Lower value test',
  }, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie })).status, 400);
  assert.equal((await read(request(`/products/${pEx50.id}`))).stock, 4);
  assert.equal((await read(request(`/products/${pEx40.id}`))).stock, 5);

  // Higher-value exchange ($50 -> $60) processed directly by Cashier B: transferred $50, additional $10, cash refund $0
  const exKey1 = randomUUID();
  const higherEx = await read(request(`/sales/${origExSale.id}/exchange`, 'POST', {
    items: [{ product_id: pEx60.id, quantity: 1 }],
    reason: 'Upgrade to $60 silk',
    payment_method: 'cash',
    cash_tendered_usd: 10,
    expected_additional_usd: 10,
  }, { 'Idempotency-Key': exKey1, Cookie: cashierBCookie }));
  assert.equal(higherEx.transferred_payment_usd, 50);
  assert.equal(higherEx.additional_payment_usd, 10);
  assert.equal(higherEx.cash_refund, 0);
  assert.equal(higherEx.original_sale.invoice_status, 'RETURN');
  assert.equal(higherEx.original_sale.replaced_by_sale_id, higherEx.replacement_sale.id);
  assert.equal(higherEx.replacement_sale.invoice_status, 'NEW');
  assert.equal(higherEx.replacement_sale.replaces_sale_id, origExSale.id);
  assert.notEqual(higherEx.replacement_sale.reference_no, origExSale.reference_no);
  assert.equal(higherEx.replacement_sale.cash_tendered_usd, 10);
  assert.equal(higherEx.replacement_sale.transferred_payment_usd, 50);
  assert.equal(higherEx.replacement_sale.additional_payment_usd, 10);
  // Stock atomically restored (pEx50: 4 -> 5) and deducted (pEx60: 5 -> 4)
  assert.equal((await read(request(`/products/${pEx50.id}`))).stock, 5);
  assert.equal((await read(request(`/products/${pEx60.id}`))).stock, 4);

  // Lost-response replay with same Idempotency-Key returns original replacement without duplicating stock moves
  const replayEx = await read(request(`/sales/${origExSale.id}/exchange`, 'POST', {
    items: [{ product_id: pEx60.id, quantity: 1 }],
    reason: 'Upgrade to $60 silk',
    payment_method: 'cash',
    cash_tendered_usd: 10,
    expected_additional_usd: 10,
  }, { 'Idempotency-Key': exKey1, Cookie: cashierBCookie }));
  assert.equal(replayEx.replacement_sale.id, higherEx.replacement_sale.id);
  assert.equal((await read(request(`/products/${pEx60.id}`))).stock, 4);

  // Duplicate exchange of already RETURN invoice rejected (409)
  assert.equal((await request(`/sales/${origExSale.id}/exchange`, 'POST', {
    items: [{ product_id: pEx60.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: 10,
  }, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie })).status, 409);

  // Equal-value exchange ($50 -> $50) + concurrent exchange attempts (only 1 succeeds)
  const eqOrigSale = await read(request('/sales', 'POST', {
    items: [{ product_id: pEx50.id, quantity: 1 }], payment_method: 'cash', cash_tendered_usd: 50,
  }, { Cookie: cashierBCookie }));
  const concurrentEx = await Promise.all([
    request(`/sales/${eqOrigSale.id}/exchange`, 'POST', {
      items: [{ product_id: pEx50.id, quantity: 1 }], reason: 'Color swap 1',
    }, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }),
    request(`/sales/${eqOrigSale.id}/exchange`, 'POST', {
      items: [{ product_id: pEx50.id, quantity: 1 }], reason: 'Color swap 2',
    }, { 'Idempotency-Key': randomUUID(), Cookie: cashierBCookie }),
  ]);
  assert.equal(concurrentEx.filter(r => r.status === 201).length, 1);
  assert.equal(concurrentEx.filter(r => r.status === 409).length, 1);

  // Dashboard excludes RETURN invoices from active totals and counts
  const cashierBExchangeDash = await read(request('/reports/dashboard', 'GET', undefined, { Cookie: cashierBCookie }));
  assert.ok(cashierBExchangeDash.returned_invoices_count >= 2);
  assert.ok(cashierBExchangeDash.transferred_payments_total >= 100);
  assert.ok(cashierBExchangeDash.recent_sales.every(s => s.invoice_status === 'NEW'));

  await read(request('/auth/logout', 'POST'));
  assert.equal((await request('/auth/me')).status, 401);
});

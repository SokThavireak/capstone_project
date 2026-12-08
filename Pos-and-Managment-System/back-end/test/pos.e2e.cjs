const assert = require('node:assert/strict');
const { execFileSync, spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { createServer } = require('node:net');
const { test } = require('node:test');
const { setTimeout: delay } = require('node:timers/promises');
const { Client } = require('pg');
require('dotenv').config({ quiet: true });

test('checkout, concurrent returns, adjustment reversal, and report download', async (t) => {
  const database = 'pidan_e2e_' + randomUUID().replaceAll('-', '');
  const postgres = new Client({
    host: process.env.DATABASE_HOST || 'localhost',
    port: Number(process.env.DATABASE_PORT || 5432),
    user: process.env.DATABASE_USER || 'pidan_pos',
    password: process.env.DATABASE_PASSWORD || 'pidan_pos_secret',
    database: process.env.DATABASE_NAME || 'postgres',
    connectionTimeoutMillis: 5000,
  });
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
  const login = await request('/auth/login', 'POST', { username: env.ADMIN_USERNAME, password });
  await read(login);
  cookie = login.headers.get('set-cookie').split(';')[0];
  assert.equal((await read(request('/auth/me'))).user.username, env.ADMIN_USERNAME);

  const product = await read(request('/products', 'POST', {
    code: 'TEST-SILK', name: 'Test silk', price: 45, stock: 10, unit: 'm',
  }));
  const stock = async () => (await read(request('/products'))).find(item => item.id === product.id).stock;
  const payload = {
    items: [{ product_id: product.id, quantity: 1.5 }],
    payment_method: 'cash', cash_tendered_usd: 70, exchange_rate: 4100,
  };
  const headers = { 'Idempotency-Key': randomUUID() };
  const sale = await read(request('/sales', 'POST', payload, headers));
  assert.equal((await read(request('/sales', 'POST', payload, headers))).id, sale.id);
  assert.equal(sale.total, 67.50);
  assert.equal(sale.totalKHR, 276750);
  assert.equal(sale.change_usd, 2.50);
  assert.equal((await read(request('/sales'))).length, 1);
  assert.equal(await stock(), 8.5);
  const invoice = await read(request(`/sales/${sale.id}`));
  const returnPath = `/sales/${sale.id}/returns`;
  const returnItem = (quantity) => ({ items: [{ sale_line_id: invoice.items[0].saleLineId, quantity }] });
  const refund = await read(request(returnPath, 'POST', returnItem(0.5)));
  assert.equal(refund.total_refund, 22.50);
  assert.equal(await stock(), 9);

  const attempts = await Promise.all(Array.from({ length: 3 }, () => request(returnPath, 'POST', returnItem(1))));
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
  const staff = await read(request('/users', 'POST', {
    group_id: cashierGroup.id, name: 'Test cashier', username: 'test_cashier',
    email: 'test-cashier@example.com', password,
  }));
  const staffLogin = await request('/auth/login', 'POST', { username: staff.username, password });
  await read(staffLogin);
  const staffCookie = staffLogin.headers.get('set-cookie').split(';')[0];
  const updatedStaff = await read(request(`/users/${staff.id}`, 'PUT', { group_id: auditorGroup.id }));
  assert.equal(updatedStaff.role, 'AUDITOR');
  assert.equal((await request('/auth/me', 'GET', undefined, { Cookie: staffCookie })).status, 401);
  const freshLogin = await read(request('/auth/login', 'POST', { username: staff.username, password }));
  assert.equal(freshLogin.user.role, 'AUDITOR');

  await read(request('/auth/logout', 'POST'));
  assert.equal((await request('/auth/me')).status, 401);
});

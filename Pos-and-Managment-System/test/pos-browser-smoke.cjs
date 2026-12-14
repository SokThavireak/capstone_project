
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { chromium } = require(join(process.env.PIDAN_BROWSER_DIR, 'node_modules', 'playwright-core'))
const app = 'http://127.0.0.1:43171'
const api = 'http://127.0.0.1:43170/api/v1'
assert.equal(process.env.DATABASE_NAME, 'pidan_browser', 'Run only against the disposable browser test stack')
const password = process.env.ADMIN_PASSWORD

async function call(path, method='GET', body, cookie) {
  const res = await fetch(api + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  assert.ok(res.ok, method+' '+path+' returned '+res.status+' '+await res.clone().text());
  return res;
}

async function browserLogin(page, username, suppliedPassword) {
  await page.goto(app + '/auth/login');
  const usernameInput = page.getByPlaceholder('admin or cashier');
  await usernameInput.fill(username);
  await page.locator('input[type=password]').fill(suppliedPassword);
  await page.locator('button[type=submit]').click();
}

(async () => {
const seeded = await call('/auth/login', 'POST', { username:'admin', password });
const cookie = seeded.headers.get('set-cookie').split(';')[0];
const groups = await (await call('/groups','GET',undefined,cookie)).json();
await call('/users','POST',{group_id:groups.find(group=>group.code==='CASHIER').id,name:'Browser Cashier',username:'browser_cashier',email:'browser-cashier@example.com',password},cookie);
await call('/users','POST',{group_id:groups.find(group=>group.code==='CASHIER').id,name:'Other Cashier',username:'browser_cashier_2',email:'browser-cashier-2@example.com',password},cookie);
const product = await (await call('/products','POST',{code:'BROWSER-SILK',name:'Browser silk',price:45,stock:10,unit:'m'},cookie)).json();

const chrome = await chromium.launch({ executablePath: process.env.PIDAN_CHROME_PATH, headless: true });
try {
  const cashier = await chrome.newContext({viewport:{width:1440,height:1000}});
  const owner = await chrome.newContext({viewport:{width:1440,height:1000}});
  const page = await cashier.newPage();
  let step = 'wrong password';
  try {
    await page.addInitScript(() => { window.print = () => { window.posPrintAttempt = true } });
    const loginRes = await page.goto(app + '/auth/login');
    assert.ok(loginRes.headers()['content-security-policy'], 'Expected Content-Security-Policy header on /auth/login');
    assert.equal(loginRes.headers()['x-content-type-options'], 'nosniff');
    await browserLogin(page,'browser_cashier','wrong-password');
    await page.getByText('Sign In Failed',{exact:true}).waitFor();
    await page.goto(app + '/dashboard');
    await page.waitForURL('**/auth/login');
    console.log('BROWSER Wrong password and direct dashboard access denied.');

    step = 'cashier checkout';
    await browserLogin(page,'browser_cashier',password);
    await page.waitForURL('**/dashboard');
    await page.goto(app + '/pos');
    await page.locator('#add-product-BROWSER-SILK').click();
    const quantity = page.getByLabel('Quantity for Browser silk');
    await quantity.fill('1.5');
    await quantity.blur();
    await page.keyboard.press('F2');
    await page.getByRole('button',{name:'Cash Payment'}).click();
    assert.equal(await page.locator('#confirmPrintBtn').isDisabled(), false, 'Exact USD tender ($67.50) must be confirmable even when KHR rounds up to 276,800');
    await page.getByPlaceholder('0.00',{exact:true}).fill('70');
    await page.getByText('$2.50',{exact:true}).first().waitFor();
    await page.getByRole('button',{name:'80mm Thermal Slip'}).click();

    step = 'simulate lost checkout response';
    let recorded, firstKey;
    await page.route('**/api/v1/sales', async route => {
      if (route.request().method() !== 'POST') return route.continue();
      if (recorded) {
        assert.equal(route.request().headers()['idempotency-key'],firstKey);
        return route.continue();
      }
      firstKey = route.request().headers()['idempotency-key'];
      const accepted = await route.fetch();
      if (!accepted.ok()) {
        console.error('Checkout API status '+accepted.status()+' '+await accepted.text());
        return route.fulfill({response:accepted});
      }
      recorded = await accepted.json();
      await route.abort();
    });
    await page.locator('#confirmPrintBtn').click();
    await page.getByRole('button',{name:'Retry Original Checkout'}).click();
    await page.getByText('Sale Completed Successfully',{exact:true}).waitFor();
    await page.waitForFunction(() => window.posPrintAttempt === true);
    await page.unroute('**/api/v1/sales');
    assert.equal(recorded.total,67.5);
    assert.equal(recorded.totalKHR,276800);
    assert.equal(recorded.change_usd,2.5);
    const sales = await (await call('/sales','GET',undefined,cookie)).json();
    assert.equal(sales.length,1);
    const balance = async () => (await (await call('/products/'+product.id,'GET',undefined,cookie)).json()).stock;
    assert.equal(await balance(),8.5);
    console.log('BROWSER Sold 1.5 m at $67.50 / KHR 276,800; $2.50 change. Retry reused the key and issued one sale. Thermal print dispatch reached the browser.');

    step = 'owner invoice';
    const ownerPage = await owner.newPage();
    await browserLogin(ownerPage,'admin',password);
    await ownerPage.waitForURL('**/dashboard');
    await ownerPage.goto(app + '/print/invoice?id='+recorded.id+'&from=sales');
    await ownerPage.locator('[data-invoice-ready]').waitFor();
    const invoice = await ownerPage.locator('[data-invoice-ready]').innerText();
    assert.ok(invoice.includes(recorded.reference_no));
    assert.ok(invoice.includes('67.50'));
    assert.ok(invoice.includes('Browser Cashier'));
    await ownerPage.emulateMedia({ media: 'print' });
    assert.ok(await ownerPage.locator('[data-invoice-ready] header').isVisible());
    await ownerPage.emulateMedia({ media: 'screen' });
    await ownerPage.goto(app+'/print/invoice?ref=UNKNOWN-BROWSER-INVOICE');
    await ownerPage.getByRole('heading',{name:'Invoice Not Found'}).waitFor();
    assert.equal(await ownerPage.getByRole('button',{name:'Print A5 Invoice'}).isDisabled(),true);

    step = 'cashier direct higher-value exchange ($67.50 -> $90.00)';
    await page.goto(app+'/sales/detail?id='+recorded.id);
    await page.getByRole('button',{name:'Exchange Items'}).click();
    await page.locator('select').selectOption(String(product.id));
    await page.getByRole('button',{name:'Add Item'}).click();
    await page.locator('input[type=number]').first().fill('2');
    await page.getByPlaceholder('Additional USD').fill('22.5');
    await page.getByRole('button',{name:'Confirm Exchange'}).click();
    await page.getByText('Exchange Completed',{exact:true}).waitFor();
    await page.locator('.swal2-confirm').click();
    await page.waitForFunction(
      (origId) => {
        const id = new URL(window.location.href).searchParams.get('id');
        return Boolean(id) && id !== String(origId);
      },
      recorded.id,
    );
    const replacementId = new URL(page.url()).searchParams.get('id');
    assert.ok(replacementId && replacementId !== String(recorded.id));

    step = 'hard reload and verify saved A5 and 80mm replacement receipts';
    await page.reload();
    await page.getByText('Total Settled (PAID):',{exact:true}).first().waitFor();
    const a5DetailText = await page.locator('body').innerText();
    assert.ok(a5DetailText.includes(recorded.reference_no), 'A5 replacement must display original invoice reference');
    assert.ok(a5DetailText.includes('$67.50'));
    assert.ok(a5DetailText.includes('$22.50'));
    assert.ok(a5DetailText.includes('$90.00'));
    assert.ok(a5DetailText.includes('$0.00'));

    // Preview 80mm tab on saved invoice detail
    await page.getByRole('button',{name:'80mm Receipt'}).click();
    await page.getByTestId('thermal-80mm-receipt').waitFor();
    const inline80Text = await page.getByTestId('thermal-80mm-receipt').innerText();
    assert.ok(inline80Text.includes(recorded.reference_no));
    assert.ok(inline80Text.includes('$67.50'));
    assert.ok(inline80Text.includes('$22.50'));
    assert.ok(inline80Text.includes('$90.00'));
    assert.ok(inline80Text.includes('$0.00'));
    assert.ok(inline80Text.includes('PAID'));

    // Dedicated /print/invoice?format=80mm route + print must not modify sales/stock
    const salesBeforePrint = (await (await call('/sales','GET',undefined,cookie)).json()).length;
    const stockBeforePrint = await balance();
    await page.goto(app + '/print/invoice?id=' + replacementId + '&format=80mm&from=sales');
    await page.locator('[data-invoice-ready]').waitFor();
    const print80Text = await page.locator('[data-invoice-ready]').innerText();
    assert.ok(print80Text.includes('Original Invoice:'));
    assert.ok(print80Text.includes(recorded.reference_no));
    assert.ok(print80Text.includes('Transferred Payment:'));
    assert.ok(print80Text.includes('$67.50'));
    assert.ok(print80Text.includes('Additional Payment:'));
    assert.ok(print80Text.includes('$22.50'));
    assert.ok(print80Text.includes('Total Settled:'));
    assert.ok(print80Text.includes('$90.00'));
    assert.ok(print80Text.includes('Balance Due:'));
    assert.ok(print80Text.includes('$0.00'));
    assert.ok(print80Text.includes('PAID'));
    assert.ok(print80Text.includes('Browser Cashier'));
    await page.getByRole('button',{name:'Print 80mm Receipt'}).click();
    assert.equal((await (await call('/sales','GET',undefined,cookie)).json()).length, salesBeforePrint);
    assert.equal(await balance(), stockBeforePrint);

    step = 'equal-value exchange ($45 -> $45)';
    await page.goto(app + '/pos');
    await page.locator('#add-product-BROWSER-SILK').click();
    await page.keyboard.press('F2');
    await page.getByRole('button',{name:'Cash Payment'}).click();
    await page.locator('#quickCompleteBtn').click();
    await page.getByText('Sale Completed Successfully',{exact:true}).waitFor();
    const allSalesNow = await (await call('/sales','GET',undefined,cookie)).json();
    const eqSale = allSalesNow.find(s => s.total === 45 && s.invoice_status === 'NEW');
    assert.ok(eqSale);
    await page.goto(app + '/sales/detail?id=' + eqSale.id);
    await page.getByRole('button',{name:'Exchange Items'}).click();
    await page.locator('select').selectOption(String(product.id));
    await page.getByRole('button',{name:'Add Item'}).click();
    await page.getByRole('button',{name:'Confirm Exchange'}).click();
    await page.getByText('Exchange Completed',{exact:true}).waitFor();
    await page.locator('.swal2-confirm').click();
    await page.getByText('Total Settled (PAID):',{exact:true}).first().waitFor();

    step = 'verify browser dashboard displays actual collections matching API';
    const dashboard = await (await call('/reports/dashboard','GET',undefined,cookie)).json();
    assert.equal(dashboard.net_revenue, 135);
    assert.equal(dashboard.sales_count, 2);
    assert.equal(dashboard.returned_invoices_count, 2);
    assert.equal(dashboard.actual_collections_usd, 135);
    assert.equal(dashboard.exchange_topup_collections_usd, 22.5);

    await page.goto(app + '/dashboard');
    await page.getByTestId('dashboard-actual-collections').waitFor();
    await page.waitForFunction(() => {
      const el = document.querySelector('[data-testid="dashboard-actual-collections"]');
      return el && el.innerText.includes('$135.00');
    });
    const activeSalesText = await page.getByTestId('dashboard-active-sales').innerText();
    const actualColText = await page.getByTestId('dashboard-actual-collections').innerText();
    const topupText = await page.getByTestId('dashboard-exchange-topups').innerText();
    const activeInvText = await page.getByTestId('dashboard-active-invoices').innerText();
    assert.ok(activeSalesText.includes('$135.00'), 'Dashboard active sales must match API $135.00');
    assert.ok(actualColText.includes('$135.00'), 'Dashboard actual collections must match API $135.00');
    assert.ok(topupText.includes('$22.50'), 'Dashboard exchange top-ups must match API $22.50');
    assert.ok(activeInvText.includes('2'), 'Dashboard active invoice count must match API 2');

    step = 'verify another cashier cannot access saved replacement receipt';
    const otherCashierCtx = await chrome.newContext({viewport:{width:1440,height:1000}});
    try {
      const otherPage = await otherCashierCtx.newPage();
      await browserLogin(otherPage, 'browser_cashier_2', password);
      await otherPage.waitForURL('**/dashboard');
      await otherPage.goto(app + '/print/invoice?id=' + replacementId + '&format=80mm&from=sales');
      await otherPage.getByRole('heading',{name:'Invoice Not Found'}).waitFor();
      assert.equal(await otherPage.getByRole('button',{name:'Print 80mm Receipt'}).isDisabled(), true);
    } finally {
      await otherCashierCtx.close();
    }
    assert.equal(await balance(), 7);
    console.log('BROWSER Verified A5 + 80mm saved replacement receipts ($67.50 transferred, $22.50 top-up, $90.00 settled, $0.00 due, PAID), equal-value exchange, dashboard actual collections ($135.00 / $22.50 top-ups), and cross-cashier isolation.');
  } catch (error) {
    console.error('Browser stage '+step+' at '+page.url());
    throw error;
  }
} finally { await chrome.close() }
})().catch(error=>{console.error(error.message);process.exitCode=1});

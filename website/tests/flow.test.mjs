// End to end, in a real browser: order -> admin -> stock -> delivery -> review -> publish.
// Needs the site running (npm run build && npm start) on a TEST database, plus ADMIN_EMAIL and ADMIN_PASSWORD.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import pg from "pg";
import sharp from "sharp";
import { chromium } from "playwright-core";

const site = process.env.SITE_URL || "http://localhost:3000";
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const one = async (s, a) => (await db.query(s, a)).rows[0];
let browser, shop, admin, order;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  shop = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  admin = await (await browser.newContext()).newPage();
  await db.query("truncate orders, customers, rate_limits cascade; update products set price_minor=null, stock=null; delete from settings");
});
after(async () => { await browser.close(); await db.end(); });
const save = async (page, name) => { await page.getByRole("button", { name }).click(); await page.getByRole("status").first().waitFor(); };

test("admin pages and data are closed to visitors", async () => {
  for (const p of ["/admin", "/admin/orders", "/admin/orders/export", "/admin/customers", "/admin/content"]) {
    const r = await fetch(site + p, { redirect: "manual" }), body = await r.text();
    assert.ok(r.status === 307 || body.includes("/admin/login"), `${p} answered ${r.status}`);
  }
  const r = await fetch(site + "/api/auth/sign-up/email", { method: "POST", headers: { "content-type": "application/json", origin: site }, body: JSON.stringify({ email: "x@example.com", password: "long-enough-password", name: "x" }) });
  assert.ok(r.status >= 400); assert.equal((await one(`select count(*)::int n from "user" where email='x@example.com'`)).n, 0);
});
test("wrong password is refused, right one opens the panel", async () => {
  await admin.goto(site + "/admin/login");
  await admin.getByLabel("البريد الإلكتروني").fill(process.env.ADMIN_EMAIL); await admin.getByLabel("كلمة المرور").fill("wrong-password-1");
  await admin.getByRole("button", { name: "دخول" }).click(); await admin.locator("form [role=alert]").waitFor();
  await admin.getByLabel("كلمة المرور").fill(process.env.ADMIN_PASSWORD); await admin.getByRole("button", { name: "دخول" }).click();
  await admin.waitForURL(site + "/admin");
});
test("admin sets price, stock, photo and shipping", async () => {
  await admin.goto(site + "/admin/products"); await admin.getByRole("row", { name: /كريم سم النحل/ }).getByRole("link").click();
  await admin.getByLabel("السعر بالجنيه").fill("149.50"); await admin.getByLabel("المخزون").fill("3");
  await admin.locator("[name=photos]").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: await sharp({ create: { width: 60, height: 60, channels: 3, background: "#c80" } }).png().toBuffer() });
  await save(admin, "حفظ المنتج");
  assert.deepEqual(await one("select price_minor, stock, model from products where slug='bee-venom-cream'"), { price_minor: 14950, stock: 3, model: "jar" });
  const m = await one("select media_id from product_images"); assert.equal((await fetch(`${site}/media/${m.media_id}`)).headers.get("content-type"), "image/webp");
  await db.query("delete from media");
  await admin.goto(site + "/admin/content"); await admin.getByLabel("سعر الشحن بالجنيه").fill("50"); await admin.getByLabel("رقم واتساب").fill("01012345678");
  await save(admin, "حفظ الإعدادات"); assert.equal((await one("select value from settings where key='whatsapp'")).value, "201012345678");
});
test("order form explains mistakes and keeps what was typed", async () => {
  await shop.goto(site + "/ar"); await shop.getByRole("link", { name: "اطلب كريم سم النحل الآن" }).click();
  await shop.getByLabel("الاسم بالكامل").fill("سارة أحمد"); await shop.getByLabel(/رقم الهاتف/).fill("123");
  await shop.getByRole("button", { name: "تأكيد الطلب" }).click();
  await shop.getByText("اكتب رقم موبايل مصري صحيحًا من 11 رقمًا.").waitFor(); assert.equal(await shop.getByLabel("الاسم بالكامل").inputValue(), "سارة أحمد");
  assert.equal((await one("select count(*)::int n from orders")).n, 0);
});
test("customer orders, price comes from the database, stock drops", async () => {
  await shop.getByRole("button", { name: "زيادة كريم سم النحل" }).click(); await shop.getByLabel(/رقم الهاتف/).fill("+20 ١٠١٢٣٤٥٦٧٨");
  await shop.getByLabel("المحافظة").selectOption("الجيزة"); await shop.getByLabel(/العنوان بالتفصيل/).fill("الدقي، شارع التحرير، عقار 5");
  await shop.getByRole("button", { name: "تأكيد الطلب" }).click(); await shop.waitForURL(/\/ar\/order\//);
  order = await one("select * from orders"); assert.equal(order.total_minor, 2 * 14950 + 5000); assert.equal(order.phone, "01012345678");
  assert.equal((await one("select stock from products where slug='bee-venom-cream'")).stock, 1);
  const page = await shop.locator("main").innerText(); assert.ok(page.includes(order.number)); assert.ok(!page.includes("سارة") && !page.includes("الدقي"), "confirmation link must not reveal the customer");
});
test("cannot order more than the stock", async () => {
  await shop.goto(site + "/en/products/bee-venom-cream"); await shop.getByRole("link", { name: "Order Bee Venom Cream now" }).click();
  assert.ok(await shop.getByRole("button", { name: "Increase Bee Venom Cream" }).isDisabled());
  await db.query("update products set stock=0 where slug='bee-venom-cream'"); // sold while the form was open
  await shop.getByLabel("Full name").fill("Omar Ali"); await shop.getByLabel(/Phone number/).fill("01112345678"); await shop.getByLabel("Governorate").selectOption("القاهرة"); await shop.getByLabel(/Full address/).fill("Nasr City, street 9");
  await shop.getByRole("button", { name: "Confirm order" }).click(); await shop.getByText("That quantity is not available right now.", { exact: false }).waitFor();
  assert.equal((await one("select count(*)::int n from orders")).n, 1);
});
test("cancelling returns stock; review needs a delivered order", async () => {
  const set = async (s) => { await admin.goto(`${site}/admin/orders/${order.id}`); await admin.getByLabel("الحالة").selectOption(s); await save(admin, "تحديث الحالة"); };
  await set("cancelled"); assert.equal((await one("select stock from products where slug='bee-venom-cream'")).stock, 2);
  await set("confirmed"); assert.equal((await one("select stock from products where slug='bee-venom-cream'")).stock, 0);
  const review = async () => {
    await shop.goto(site + "/ar/review"); await shop.getByLabel("رقم الطلب", { exact: true }).fill(order.number); await shop.getByLabel("رقم الهاتف المستخدم في الطلب").fill("01012345678");
    await shop.getByLabel("الاسم الذي يظهر مع التقييم").fill("سارة"); await shop.locator("label[for=r4]").click(); await shop.getByLabel("تجربتك مع المنتج").fill("قوام الكريم ناعم <b>x</b>"); await shop.getByRole("button", { name: "إرسال التقييم" }).click();
  };
  await review(); await shop.locator("form [role=alert]").waitFor(); assert.equal((await one("select count(*)::int n from reviews")).n, 0);
  await set("delivered"); await review(); await shop.getByText("وصل تقييمك").waitFor();
  assert.ok(!(await (await fetch(site + "/ar")).text()).includes("قوام الكريم ناعم &lt;"), "unapproved review must stay hidden");
  await admin.goto(site + "/admin/reviews"); await admin.getByRole("button", { name: "نشر", exact: true }).click(); await admin.getByText("منشور").first().waitFor();
  assert.ok((await (await fetch(site + "/ar")).text()).includes("قوام الكريم ناعم &lt;b&gt;"));
});
test("export, erase customer data, and SEO files", async () => {
  const csv = await admin.evaluate(async () => (await fetch("/admin/orders/export")).text()); assert.ok(csv.includes("سارة أحمد"));
  await admin.goto(site + "/admin/customers"); await admin.getByText("حذف البيانات", { exact: true }).click(); await admin.getByRole("button", { name: "نعم، حذف البيانات" }).click(); await admin.getByText("لا يوجد عملاء").waitFor();
  assert.deepEqual(await one("select name, phone, address from orders"), { name: "محذوف", phone: "", address: "" });
  const html = await (await fetch(site + "/ar/products/bee-venom-cream")).text();
  assert.match(html, /<html lang="ar" dir="rtl"/); assert.match(html, /hrefLang="en"/i); assert.match(html, /"@type":"Product"/); assert.match(html, /"price":"149.50"/);
  assert.match(await (await fetch(site + "/sitemap.xml")).text(), /en\/products\/bee-venom-massage-oil/); assert.match(await (await fetch(site + "/robots.txt")).text(), /Disallow: \/admin/);
  assert.equal((await fetch(site + "/ar/products/none")).status, 404);
});
test("no sideways scroll on phone, tablet or desktop", async () => {
  await Promise.all([360, 768, 1366].flatMap((w) => ["/ar", "/en", "/ar/products/bee-venom-cream", "/ar/review", "/admin/content"].map(async (u) => {
    const p = await (u.startsWith("/admin") ? admin.context() : shop.context()).newPage(); await p.setViewportSize({ width: w, height: 800 }); await p.goto(site + u);
    assert.ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${u} at ${w}`); await p.close();
  })));
});

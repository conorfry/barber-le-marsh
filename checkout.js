// Checkout for Instagram/Facebook Shops.
//
// Meta sends shoppers to /checkout?products=SKU:QTY[,SKU:QTY...]
//
// With STRIPE_SECRET_KEY set (a restricted key with Checkout Sessions: Write is
// enough), every item and quantity goes into one Stripe Checkout page.
// Without it, or if Stripe errors, one item goes to its Payment Link and
// several items go to a basket page with a Buy button for each.

const { PRODUCTS, buyUrlFor } = require('./products');

const SITE = 'https://barberlemarsh.co.uk';
const MAX_QTY = 10;
const COLLECTION_NOTE = 'Click & collect only: pick up from Barber le Marsh, 20 High Street, Burgh le Marsh, PE24 5JS during opening hours.';

const esc = s => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const display = n => (Number.isInteger(n) ? `£${n}` : `£${n.toFixed(2)}`);

// "GC100A:2,OS50A:1" → [{ product, qty }], merged by SKU, out-of-stock dropped.
function parseBasket(param) {
  const bySku = new Map();
  for (const raw of String(param || '').split(',')) {
    const [id, q] = decodeURIComponent(raw).split(':').map(s => (s || '').trim());
    const product = PRODUCTS.find(p => p.sku === id);
    if (!product || !product.inStock) continue;
    const qty = Math.max(1, Math.min(MAX_QTY, parseInt(q, 10) || 1));
    const prev = bySku.get(id);
    bySku.set(id, { product, qty: Math.min(MAX_QTY, (prev ? prev.qty : 0) + qty) });
  }
  return [...bySku.values()];
}

async function createStripeSession(items, coupon) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !items.length || items.some(i => !i.product.stripeProduct)) return null;

  const form = new URLSearchParams();
  form.set('mode', 'payment');
  form.set('success_url', `${SITE}/order-confirmed?session_id={CHECKOUT_SESSION_ID}`);
  form.set('cancel_url', `${SITE}/shop.html`);
  form.set('phone_number_collection[enabled]', 'true');
  form.set('custom_text[submit][message]', COLLECTION_NOTE);
  form.set('metadata[source]', 'meta_shop');
  if (coupon) form.set('metadata[meta_coupon]', String(coupon).slice(0, 100));
  items.forEach(({ product, qty }, i) => {
    form.set(`line_items[${i}][quantity]`, String(qty));
    form.set(`line_items[${i}][price_data][currency]`, 'gbp');
    form.set(`line_items[${i}][price_data][product]`, product.stripeProduct);
    form.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(product.price * 100)));
    form.set(`line_items[${i}][adjustable_quantity][enabled]`, 'true');
    form.set(`line_items[${i}][adjustable_quantity][minimum]`, '0');
    form.set(`line_items[${i}][adjustable_quantity][maximum]`, String(MAX_QTY));
  });

  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    const data = await res.json();
    if (!res.ok || !data.url) {
      console.error('Stripe checkout session failed:', data.error ? data.error.message : res.status);
      return null;
    }
    return data.url;
  } catch (err) {
    console.error('Stripe checkout session error:', err.message);
    return null;
  }
}

function shell(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>${esc(title)} | BARBER LE MARSH</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Outfit:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="icon" type="image/png" href="/favicon.png">
  <link rel="stylesheet" href="/css/style.css">
  <style>
    .co { background: var(--charcoal); min-height: 100vh; padding: calc(var(--nav-h) + 56px) 24px 80px; }
    .co-inner { max-width: 640px; margin: 0 auto; }
    .co h1 { font-size: 34px; font-weight: 700; color: var(--cream); margin-bottom: 10px; letter-spacing: -.5px; }
    .co p { font-size: 15px; color: rgba(220,220,220,.6); line-height: 1.7; }
    .co-list { margin: 28px 0; border-top: 1px solid rgba(255,255,255,.08); }
    .co-item { display: flex; align-items: center; gap: 16px; padding: 16px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
    .co-item img { width: 64px; height: 64px; border-radius: 10px; object-fit: cover; background: var(--egyptian-cotton); }
    .co-item-name { flex: 1; color: var(--cream); font-weight: 600; font-size: 15px; }
    .co-item-name small { display: block; font-weight: 400; color: rgba(220,220,220,.5); font-size: 13px; margin-top: 2px; }
    .co-item .btn { border-radius: 999px; padding: 10px 20px; font-size: 13px; text-decoration: none; }
    .co-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 28px; }
    .co-actions .btn { border-radius: 999px; }
  </style>
</head>
<body>
<nav class="nav scrolled">
  <div class="nav-inner">
    <a href="/" class="nav-logo" aria-label="Barber le Marsh — Home"><span class="nav-logo-text">Barber le Marsh</span></a>
  </div>
</nav>
<main class="co"><div class="co-inner">${body}</div></main>
<footer class="footer">
  <div class="footer-inner">
    <p class="footer-brand">Barber le Marsh</p>
    <p class="footer-est">Established 2026 🇬🇧</p>
    <a href="https://maps.app.goo.gl/KYxmgyLJp97zuMnV7" target="_blank" rel="noopener" class="footer-address">20 High Street, Burgh le Marsh, PE24 5JS</a>
  </div>
</footer>
</body>
</html>`;
}

function renderBasketPage(items) {
  const total = items.reduce((t, i) => t + i.product.price * i.qty, 0);
  return shell('Your basket', `
    <h1>Your basket</h1>
    <p>Tap Buy on each product to pay for it. You can set the quantity on the payment page. ${esc(COLLECTION_NOTE)}</p>
    <div class="co-list">
      ${items.map(({ product: p, qty }) => `
      <div class="co-item">
        <img src="${p.images[0]}" alt="">
        <div class="co-item-name">${esc(p.name)} <small>${qty} × ${display(p.price)} · ${esc(p.size)}</small></div>
        <a class="btn btn-red" href="${esc(buyUrlFor(p))}" rel="noopener">Buy</a>
      </div>`).join('')}
    </div>
    <p>Basket total: <strong style="color:var(--cream)">${display(total)}</strong></p>
    <div class="co-actions"><a class="btn btn-ghost-light" href="/shop.html">Back to the shop</a></div>`);
}

function renderOrderConfirmed() {
  return shell('Order confirmed', `
    <h1>Thanks for your order</h1>
    <p>Your receipt is on its way by email. Your order will be ready to collect from Barber le Marsh, 20 High Street, Burgh le Marsh, PE24 5JS.</p>
    <p>Opening hours: Tue, Wed &amp; Fri 10–6 · Thu 12–8 · Sat 10–4. Just give your name at the shop.</p>
    <div class="co-actions">
      <a class="btn btn-red" href="/shop.html">Back to the shop</a>
      <a class="btn btn-ghost-light" href="/hours.html">Opening hours</a>
    </div>`);
}

// Express handler for GET /checkout
async function checkoutHandler(req, res) {
  const items = parseBasket(req.query.products);
  if (!items.length) return res.redirect(302, '/shop.html');

  const stripeUrl = await createStripeSession(items, req.query.coupon);
  if (stripeUrl) return res.redirect(303, stripeUrl);

  if (items.length === 1) return res.redirect(302, buyUrlFor(items[0].product));
  res.type('html').send(renderBasketPage(items));
}

module.exports = { checkoutHandler, renderOrderConfirmed, parseBasket };

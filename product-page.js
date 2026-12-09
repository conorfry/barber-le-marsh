// Server-rendered product pages and the Meta catalogue feed.
const { PRODUCTS, FRESHA_STORE_URL, buyUrlFor } = require('./products');

const SITE = 'https://barberlemarsh.co.uk';
const PIXEL_ID = '1310190450505515';
const BRAND = 'Barber le Marsh';

const esc = s => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const money = n => n.toFixed(2);
const display = n => (Number.isInteger(n) ? `£${n}` : `£${n.toFixed(2)}`);
const productUrl = p => `${SITE}/shop/${p.slug}`;
const fullTitle = p => `${BRAND} ${p.name} ${p.size}`;

function renderProductPage(p) {
  const others = PRODUCTS.filter(o => o.slug !== p.slug);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${BRAND} ${p.name}`,
    sku: p.sku,
    description: p.description,
    image: p.images.map(i => SITE + i),
    url: productUrl(p),
    brand: { '@type': 'Brand', name: BRAND },
    category: p.category,
    offers: {
      '@type': 'Offer',
      url: productUrl(p),
      priceCurrency: 'GBP',
      price: money(p.price),
      availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<!-- Meta Pixel Code -->
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${PIXEL_ID}');
fbq('track', 'PageView');
fbq('track', 'ViewContent', { content_ids: ['${p.sku}'], content_type: 'product', content_name: ${JSON.stringify(p.name)}, value: ${money(p.price)}, currency: 'GBP' });
</script>
<noscript><img height="1" width="1" style="display:none"
src="https://www.facebook.com/tr?id=${PIXEL_ID}&ev=PageView&noscript=1"
/></noscript>
<!-- End Meta Pixel Code -->
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(p.name)} ${esc(p.size)} | BARBER LE MARSH</title>
  <meta name="description" content="${esc(p.description)}">
  <link rel="canonical" href="${productUrl(p)}">
  <meta property="og:type" content="product">
  <meta property="og:title" content="${esc(fullTitle(p))}">
  <meta property="og:description" content="${esc(p.description)}">
  <meta property="og:url" content="${productUrl(p)}">
  <meta property="og:image" content="${SITE}${p.images[0]}">
  <meta property="product:brand" content="${BRAND}">
  <meta property="product:availability" content="${p.inStock ? 'in stock' : 'out of stock'}">
  <meta property="product:condition" content="new">
  <meta property="product:price:amount" content="${money(p.price)}">
  <meta property="product:price:currency" content="GBP">
  <meta property="product:retailer_item_id" content="${p.sku}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=Outfit:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="icon" type="image/png" href="/favicon.png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="/css/style.css">
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <style>
    .pdp { background: var(--charcoal); padding: calc(var(--nav-h) + 48px) 24px 80px; min-height: 100vh; }
    .pdp-inner { max-width: 1080px; margin: 0 auto; }
    .pdp-crumb { font-size: 12px; letter-spacing: .08em; text-transform: uppercase; margin-bottom: 28px; }
    .pdp-crumb a { color: rgba(220,220,220,.45); text-decoration: none; }
    .pdp-crumb a:hover { color: var(--cream); }
    .pdp-grid { display: grid; grid-template-columns: 1.05fr 1fr; gap: 56px; align-items: start; }
    .pdp-main-img { aspect-ratio: 1/1; border-radius: 16px; overflow: hidden; background: var(--egyptian-cotton); }
    .pdp-main-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .pdp-thumbs { display: flex; gap: 10px; margin-top: 12px; }
    .pdp-thumbs button { width: 76px; height: 76px; padding: 0; border-radius: 10px; overflow: hidden; border: 2px solid transparent; background: var(--egyptian-cotton); cursor: pointer; }
    .pdp-thumbs button.is-active { border-color: var(--cream); }
    .pdp-thumbs img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .pdp-num { font-family: var(--logo); font-size: 12px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--red); margin-bottom: 10px; }
    .pdp-name { font-size: 40px; font-weight: 700; color: var(--cream); line-height: 1.08; letter-spacing: -.6px; margin-bottom: 10px; }
    .pdp-notes { font-size: 14px; color: rgba(220,220,220,.7); margin-bottom: 22px; }
    .pdp-price { font-size: 28px; font-weight: 700; color: var(--cream); }
    .pdp-size { font-size: 14px; color: rgba(220,220,220,.4); margin-left: 10px; }
    .pdp-desc { font-size: 16px; color: rgba(220,220,220,.65); line-height: 1.7; margin: 22px 0 28px; }
    .pdp-buy { display: inline-flex; width: 100%; justify-content: center; border-radius: 999px; padding: 18px 32px; font-size: 16px; }
    .pdp-fulfil { font-size: 13px; color: rgba(220,220,220,.5); line-height: 1.6; margin-top: 14px; text-align: center; }
    .pdp-section { margin-top: 32px; padding-top: 24px; border-top: 1px solid rgba(255,255,255,.08); }
    .pdp-section h2 { font-size: 13px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--cream); margin-bottom: 10px; }
    .pdp-section p { font-size: 15px; color: rgba(220,220,220,.6); line-height: 1.7; }
    .pdp-oos { display: inline-block; font-size: 11px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--cream); background: var(--red); border-radius: 20px; padding: 5px 12px; margin-left: 10px; vertical-align: middle; }
    .pdp-more { margin-top: 80px; }
    .pdp-more h2 { font-size: 22px; font-weight: 700; color: var(--cream); margin-bottom: 20px; }
    .pdp-more-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
    .pdp-more a { text-decoration: none; color: var(--cream); }
    .pdp-more img { width: 100%; aspect-ratio: 1/1; object-fit: cover; border-radius: 12px; background: var(--egyptian-cotton); display: block; }
    .pdp-more span { display: block; font-size: 13px; font-weight: 600; margin-top: 8px; }
    .pdp-more small { font-size: 12px; color: rgba(220,220,220,.45); }
    @media (max-width: 860px) {
      .pdp-grid { grid-template-columns: 1fr; gap: 32px; }
      .pdp-name { font-size: 32px; }
      .pdp-more-grid { grid-template-columns: repeat(2, 1fr); }
    }
  </style>
</head>
<body>

<nav class="nav scrolled" id="nav">
  <div class="nav-inner">
    <a href="/" class="nav-logo" aria-label="Barber le Marsh — Home">
      <span class="nav-logo-text">Barber le Marsh</span>
    </a>
    <ul class="nav-links" id="nav-links">
      <li><a href="/">Home</a></li>
      <li><a href="/services.html">Services</a></li>
      <li><a href="/hours.html">Hours</a></li>
      <li><a href="/shop.html" style="color:var(--cream)">Shop</a></li>
      <li><a href="/weddings.html">Weddings</a></li>
      <li><a href="https://www.fresha.com/book-now/barber-le-marsh-nvpetmhn/all-offer?share=true&pId=2889970" class="nav-cta" target="_blank" rel="noopener">Book Now</a></li>
    </ul>
    <button class="nav-burger" id="nav-burger" aria-label="Open menu">
      <span></span><span></span><span></span>
    </button>
  </div>
</nav>

<main class="pdp">
  <div class="pdp-inner">
    <p class="pdp-crumb"><a href="/shop.html">Shop</a> &nbsp;/&nbsp; <a href="/shop/${p.slug}">${esc(p.name)}</a></p>
    <div class="pdp-grid">
      <div>
        <div class="pdp-main-img"><img id="pdp-main" src="${p.images[0]}" alt="${esc(BRAND)} ${esc(p.name)}, ${esc(p.size)}" width="800" height="800"></div>
        ${p.images.length > 1 ? `<div class="pdp-thumbs">${p.images.map((img, i) => `<button type="button" data-src="${img}" class="${i === 0 ? 'is-active' : ''}" aria-label="Show image ${i + 1}"><img src="${img}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
      </div>
      <div>
        <p class="pdp-num">No. ${p.num} · ${esc(p.tag)}</p>
        <h1 class="pdp-name">${esc(p.name)}</h1>
        <p class="pdp-notes">${esc(p.notes)}</p>
        <p><span class="pdp-price">${display(p.price)}</span><span class="pdp-size">${esc(p.size)}</span>${p.inStock ? '' : '<span class="pdp-oos">Out of stock</span>'}</p>
        <p class="pdp-desc">${esc(p.description)}</p>
        ${p.inStock
          ? `<a href="${esc(buyUrlFor(p))}" class="btn btn-red pdp-buy" id="pdp-buy" rel="noopener">Buy now · ${display(p.price)}</a>`
          : `<span class="btn btn-ghost-light pdp-buy" aria-disabled="true">Out of stock</span>`}
        <p class="pdp-fulfil">Order and pay online, then collect from 20 High Street, Burgh le Marsh during <a href="/hours.html" style="color:inherit">opening hours</a>.</p>
        <div class="pdp-section">
          <h2>How to use</h2>
          <p>${esc(p.howTo)}</p>
        </div>
        <div class="pdp-section">
          <h2>Collection</h2>
          <p>Free click &amp; collect from the shop. Or pick one up next time you're in for a cut, and we'll help you choose the right product for your hair.</p>
        </div>
      </div>
    </div>

    <div class="pdp-more">
      <h2>More from the range</h2>
      <div class="pdp-more-grid">
        ${others.map(o => `<a href="/shop/${o.slug}"><img src="${o.images[0]}" alt="${esc(o.name)}" loading="lazy"><span>${esc(o.name)}</span><small>${display(o.price)} · ${esc(o.size)}</small></a>`).join('')}
      </div>
    </div>
  </div>
</main>

<footer class="footer">
  <div class="footer-inner">
    <p class="footer-brand">Barber le Marsh</p>
    <p class="footer-est">Established 2026 🇬🇧</p>
    <a href="https://maps.app.goo.gl/KYxmgyLJp97zuMnV7" target="_blank" rel="noopener" class="footer-address">20 High Street, Burgh le Marsh, PE24 5JS</a>
  </div>
</footer>

<script>
  const burger   = document.getElementById('nav-burger');
  const navLinks = document.getElementById('nav-links');
  burger.addEventListener('click', () => {
    const open = navLinks.classList.toggle('is-open');
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  document.querySelectorAll('.pdp-thumbs button').forEach(b => {
    b.addEventListener('click', () => {
      document.getElementById('pdp-main').src = b.dataset.src;
      document.querySelectorAll('.pdp-thumbs button').forEach(x => x.classList.toggle('is-active', x === b));
    });
  });
  const buy = document.getElementById('pdp-buy');
  if (buy) buy.addEventListener('click', () => {
    if (window.fbq) fbq('track', 'InitiateCheckout', { content_ids: ['${p.sku}'], content_type: 'product', value: ${money(p.price)}, currency: 'GBP', num_items: 1 });
  });
</script>

</body>
</html>`;
}

// Meta Commerce Manager data feed (CSV). Add this URL as a scheduled feed so the
// catalogue updates itself whenever products.js changes.
function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function renderCatalogCsv() {
  const header = ['id', 'title', 'description', 'availability', 'condition', 'price', 'link',
    'image_link', 'additional_image_link', 'brand', 'google_product_category', 'product_type', 'size'];
  const rows = PRODUCTS.map(p => [
    p.sku,
    fullTitle(p),
    `${p.description} ${p.notes.replace(/ · /g, ', ')}. Click & collect from Burgh le Marsh, Lincolnshire.`,
    p.inStock ? 'in stock' : 'out of stock',
    'new',
    `${money(p.price)} GBP`,
    productUrl(p),
    SITE + p.images[0],
    p.images.slice(1).map(i => SITE + i).join(','),
    BRAND,
    p.category === 'Grooming' ? 'Health & Beauty > Personal Care > Shaving & Grooming' : 'Health & Beauty > Personal Care > Hair Care > Hair Styling Products',
    `${p.category} > ${p.tag}`,
    p.size,
  ]);
  return [header, ...rows].map(r => r.map(csvCell).join(',')).join('\n') + '\n';
}

// Instagram/Facebook "checkout URL": Meta sends shoppers to
//   /checkout?products=SKU:QTY[,SKU:QTY...]
// One product → straight to its payment link. Several → the shop page.
function checkoutRedirect(productsParam) {
  const items = String(productsParam || '')
    .split(',')
    .map(s => decodeURIComponent(s).split(':')[0].trim())
    .filter(Boolean);
  const found = items.map(id => PRODUCTS.find(p => p.sku === id)).filter(Boolean);
  if (found.length === 1) return found[0].inStock ? buyUrlFor(found[0]) : `/shop/${found[0].slug}`;
  if (found.length > 1) return '/shop.html';
  return '/shop.html';
}

module.exports = { renderProductPage, renderCatalogCsv, checkoutRedirect, PRODUCTS, FRESHA_STORE_URL };

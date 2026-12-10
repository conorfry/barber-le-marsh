// Single source of truth for the product range.
// Used by the product pages (/shop/:slug), the Meta catalogue feed (/catalog.csv)
// and the Instagram checkout redirect (/checkout).
//
// buyUrl: the product's Stripe Payment Link (single-item buy button).
// stripeProduct: the Stripe product ID, used to build basket checkouts with
// several items when STRIPE_SECRET_KEY is set on the server.

const FRESHA_STORE_URL = 'https://www.fresha.com/store/barber-le-marsh-shop-h8b1nctg?share=true&pId=2889970';

const PRODUCTS = [
  {
    sku: 'GC100A',
    slug: 'grooming-hair-clay',
    num: '01',
    name: 'Grooming Hair Clay',
    tag: 'Clay',
    notes: 'Coconut & Citrus · Strong hold · Matte finish',
    description: 'Strong hold with a clean matte finish. Workable all day — ideal for skin fades, textured crops, tapers and everything in between.',
    howTo: 'Warm a fingertip-sized amount between your palms and work through dry or towel-dried hair, roots first. Shape with fingers for texture or a comb for a neater finish.',
    size: '100ml',
    price: 15.00,
    category: 'Hair Styling',
    images: ['/products/01-grooming-hair-clay-studio.jpg', '/products/01-grooming-hair-clay.jpg', '/products/01-grooming-hair-clay-texture.jpg'],
    inStock: true,
    stripeProduct: 'prod_VmShar6aAxQigj',
    buyUrl: 'https://buy.stripe.com/14AdR86Z11mHd1x0NWaEE00',
  },
  {
    sku: 'DC100A',
    slug: 'defining-hair-cream',
    num: '02',
    name: 'Defining Hair Cream',
    tag: 'Cream',
    notes: 'Lavender & Vanilla · Strong hold · Natural shine',
    description: 'Strong hold with a natural shine. Defines shape and texture without the crunch — for slick-backs, side parts and polished, classic styles.',
    howTo: 'Work a small amount through damp or dry hair and comb into place. Add more for extra hold.',
    size: '100ml',
    price: 15.00,
    category: 'Hair Styling',
    images: ['/products/02-defining-hair-cream-studio.jpg', '/products/02-defining-hair-cream.jpg', '/products/02-defining-hair-cream-texture.jpg'],
    inStock: true,
    stripeProduct: 'prod_VmSj3Ef104jeiT',
    buyUrl: 'https://buy.stripe.com/5kQ9AS9796H17Hd9ksaEE01',
  },
  {
    sku: 'OS50A',
    slug: 'sea-salt-spray',
    num: '03',
    name: 'Sea Salt Spray',
    tag: 'Spray',
    notes: 'Tropical Coconut · Volume · Beach texture',
    description: 'Adds natural texture, volume and a lived-in finish. Spray through damp hair and air dry, or blow dry for extra lift. Wear it alone or as a base for clay.',
    howTo: 'Shake well. Spray 4–6 times through damp hair, then air dry or blow dry for more lift. Finish with clay or paste if you want more hold.',
    size: '50ml',
    price: 9.00,
    category: 'Hair Styling',
    images: ['/products/03-sea-salt-spray-studio.jpg', '/products/03-sea-salt-spray.jpg'],
    inStock: true,
    stripeProduct: 'prod_VmSlVgrrt246fc',
    buyUrl: 'https://buy.stripe.com/9B6eVc2IL6H17Hd9ksaEE04',
  },
  {
    sku: 'BM50SWA',
    slug: 'beard-face-moisturiser',
    num: '04',
    name: 'Beard & Face Moisturiser',
    tag: 'Moisturiser',
    notes: 'Sandalwood · Daily nourishment',
    description: 'A lightweight daily moisturiser with hemp oil for beard and skin. Massage in after washing to soften, condition and keep things looking sharp.',
    howTo: 'After washing, massage a small amount into your beard and the skin underneath. Use daily.',
    size: '50ml',
    price: 18.00,
    category: 'Grooming',
    images: ['/products/04-beard-face-moisturiser-studio.jpg', '/products/04-beard-face-moisturiser.jpg'],
    inStock: true,
    stripeProduct: 'prod_VmSmQsLWfj0heR',
    buyUrl: 'https://buy.stripe.com/eVq14m0ADghB1iP68gaEE05',
  },
  {
    sku: 'TP100A',
    slug: 'texture-hair-paste',
    num: '05',
    name: 'Texture Hair Paste',
    tag: 'Paste',
    notes: 'Lemon & Bergamot · Texture · Movement',
    description: 'Builds piecey texture and movement with a pliable hold you can rework through the day. Great for messy crops and choppy, lived-in styles.',
    howTo: 'Rub a small amount between your fingers and twist through dry hair to pick out texture. Rework through the day as needed.',
    size: '100ml',
    price: 15.00,
    category: 'Hair Styling',
    images: ['/products/05-texture-hair-paste-studio.jpg', '/products/05-texture-hair-paste.jpg', '/products/05-texture-hair-paste-texture.jpg'],
    inStock: true,
    stripeProduct: 'prod_VmSkq8gqmKkfQF',
    buyUrl: 'https://buy.stripe.com/28E28qabd8P9gdJ2W4aEE02',
  },
  {
    sku: 'SP100A',
    slug: 'shaping-hair-paste',
    num: '06',
    name: 'Shaping Hair Paste',
    tag: 'Paste',
    notes: 'Cinnamon & Nutmeg · Shape · Control',
    description: 'Firm, flexible control for shaping and structure. Work through dry hair to sculpt quiffs, pompadours and longer styles that hold their line.',
    howTo: 'Warm a small amount in your palms and work through dry hair from root to tip. Shape with a comb or fingers.',
    size: '100ml',
    price: 15.00,
    category: 'Hair Styling',
    images: ['/products/06-shaping-hair-paste-studio.jpg', '/products/06-shaping-hair-paste.jpg', '/products/06-shaping-hair-paste-texture.jpg'],
    inStock: true,
    stripeProduct: 'prod_VmSl9vv8o7N5Nd',
    buyUrl: 'https://buy.stripe.com/3cI3cuabd0iD3qX68gaEE03',
  },
];

function buyUrlFor(product) {
  return product.buyUrl || FRESHA_STORE_URL;
}

module.exports = { PRODUCTS, FRESHA_STORE_URL, buyUrlFor };

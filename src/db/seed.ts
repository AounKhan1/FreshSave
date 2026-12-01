/* Seeds the FreshSave demo database. Run: npm run db:seed  (wipes existing data). */
import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { db as defaultDb } from "./index";
import type * as schema from "./schema";
import { users, bakeries, categories, products, orders, orderItems, favourites, settings } from "./schema";

const U = (id: string) => `https://images.unsplash.com/photo-${id}`;
const IMG = {
  chocCake: [U("1606890737304-57a1ca8a5b62"), U("1602351447937-745cb720612f"), U("1768260732302-12822bd6427b")],
  cheesecake: [U("1524351199678-941a58a3df50"), U("1759303380841-55c09244fd2b"), U("1676300185983-d5f242babe34")],
  strawberryCake: [U("1602663491496-73f07481dbea"), U("1759426016293-1b8be5849a72"), U("1622621746668-59fb299bc4d7")],
  redVelvet: [U("1779885580469-28385974ca80")],
  celebrationCake: [U("1606983340126-99ab4feaa64a")],
  eclair: [U("1784841399281-40c323e95339"), U("1774119649906-c82806125e23")],
  cupcake: [U("1563729784474-d77dbb933a9e"), U("1603532648955-039310d9ed75"), U("1614707267537-b85aaf00c4b7")],
  donut: [U("1551024601-bec78aea704b"), U("1527515545081-5db817172677"), U("1618411640018-972400a01458")],
  croissant: [U("1623334044303-241021148842"), U("1763207291761-e27bb059d851"), U("1530610476181-d83430b64dcd")],
  pastry: [U("1534432182912-63863115e106"), U("1702742322469-36315505728f"), U("1786918467116-045c0f772b1f")],
  cinnamon: [U("1775582662806-2972d4878175")],
  sourdough: [U("1767065888377-e5ffb4e39645"), U("1590301157172-7ba48dd1c2b2"), U("1597604391235-a7429b4b350c")],
  baguette: [U("1768203631935-da182455aa6d"), U("1568471173242-461f0a730452")],
  slicedBread: [U("1598373182133-52452f7691ef"), U("1549931319-a545dcf3bc73"), U("1534620808146-d33bb39128b2")],
  buns: [U("1651604033534-e66b281f1981")],
  cookies: [U("1499636136210-6f4ee915583e"), U("1558961363-fa8fdf82db35"), U("1634188023615-7e08901193b6"), U("1597733153203-a54d0fbc47de")],
  brownie: [U("1606313564200-e75d5e30476c"), U("1515037893149-de7f840978e2"), U("1762922425478-7049c54bfbec")],
  macaron: [U("1558326567-98ae2405596b"), U("1569864358642-9d1684040f43")],
  samosa: [U("1601050690597-df0568f70950"), U("1772729996007-40bad08b3c40")],
  sandwich: [U("1553909489-cd47e0907980"), U("1709689156424-16fe0e05b47b"), U("1712746784291-e29d5d2694d4")],
  pizza: [U("1565299624946-b28f40a0ae38"), U("1593504049359-74330189a345")],
  quiche: [U("1767065584177-9ceb902eec7a"), U("1679116136154-1b621f97b31e")],
  muffin: [U("1607958996333-41aef7caefaa"), U("1557925923-6982bd9650ff"), U("1637861004744-0f846ef2df40")],
  puff: [U("1622941367239-8acd68fa946d"), U("1608582037152-adefa9decb70")],
};
const COVERS = [
  U("1568254183919-78a4f43a2877"), U("1583338917451-face2751d8d5"), U("1711672284661-bd70e38f31b2"),
  U("1705972018470-a89eda1c6ce4"), U("1511018556340-d16986a1c194"), U("1758797957671-20943209f1f5"),
];

type Cat = "cakes" | "pastries" | "breads" | "cookies-biscuits" | "savoury" | "snacks";
type Tmpl = { name: string; cat: Cat; img: keyof typeof IMG; price: number; desc: string };

const CATALOGUE: Tmpl[] = [
  // cakes
  { name: "Chocolate fudge cake, 2 lb", cat: "cakes", img: "chocCake", price: 2800, desc: "Moist chocolate sponge layered with dark fudge frosting. Baked this morning; best eaten today." },
  { name: "Black forest cake, 2 lb", cat: "cakes", img: "chocCake", price: 2600, desc: "Chocolate sponge, whipped cream and cherries, finished with chocolate shavings." },
  { name: "Lotus Biscoff cheesecake, 1 lb", cat: "cakes", img: "cheesecake", price: 2400, desc: "Baked cheesecake on a Biscoff crumb base with a caramelised biscuit spread top." },
  { name: "Blueberry cheesecake slice, 2 pcs", cat: "cakes", img: "cheesecake", price: 1100, desc: "New York style slices with blueberry compote." },
  { name: "Fresh strawberry cream cake, 2 lb", cat: "cakes", img: "strawberryCake", price: 2700, desc: "Vanilla chiffon, fresh cream and seasonal strawberries." },
  { name: "Red velvet cake, 1 lb", cat: "cakes", img: "redVelvet", price: 1900, desc: "Soft cocoa sponge with cream cheese frosting." },
  { name: "Pineapple cream cake, 2 lb", cat: "cakes", img: "celebrationCake", price: 2200, desc: "A Pakistani bakery classic: light sponge, pineapple and fresh cream." },
  { name: "Plain sponge tea cake", cat: "cakes", img: "chocCake", price: 650, desc: "Simple butter sponge for chai time. Keeps until tomorrow evening." },
  // pastries
  { name: "Chocolate éclairs, box of 4", cat: "pastries", img: "eclair", price: 1200, desc: "Choux pastry filled with vanilla custard and dipped in dark chocolate." },
  { name: "Butter croissants, 4 pcs", cat: "pastries", img: "croissant", price: 1000, desc: "Laminated with butter and baked at dawn. Reheat for two minutes to revive." },
  { name: "Almond croissant", cat: "pastries", img: "croissant", price: 480, desc: "Twice-baked croissant with frangipane and toasted almonds." },
  { name: "Assorted pastries, box of 6", cat: "pastries", img: "pastry", price: 1500, desc: "Mixed chocolate, pineapple and coffee pastries from today's counter." },
  { name: "Cream puffs, 6 pcs", cat: "pastries", img: "pastry", price: 900, desc: "Crisp choux shells piped with fresh cream." },
  { name: "Cinnamon rolls, 4 pcs", cat: "pastries", img: "cinnamon", price: 1100, desc: "Soft brioche swirls with cinnamon sugar and cream cheese glaze." },
  { name: "Glazed donuts, 6 pcs", cat: "pastries", img: "donut", price: 1200, desc: "Yeast-raised donuts with chocolate, strawberry and classic glaze." },
  { name: "Red velvet cupcakes, 4 pcs", cat: "pastries", img: "cupcake", price: 960, desc: "Cupcakes topped with cream cheese frosting." },
  // breads
  { name: "Sourdough country loaf", cat: "breads", img: "sourdough", price: 950, desc: "48-hour fermented loaf with a crackling crust. Day-old bread toasts beautifully." },
  { name: "French baguette, 2 pcs", cat: "breads", img: "baguette", price: 600, desc: "Thin, crisp baguettes baked in our deck oven." },
  { name: "Milky bread, large", cat: "breads", img: "slicedBread", price: 280, desc: "Soft sliced sandwich loaf made with fresh milk." },
  { name: "Whole wheat brown bread", cat: "breads", img: "slicedBread", price: 320, desc: "Sliced atta loaf with a hint of honey." },
  { name: "Multigrain sandwich loaf", cat: "breads", img: "slicedBread", price: 450, desc: "Seeded loaf with oats, flax and sunflower seeds." },
  { name: "Dinner rolls, pack of 6", cat: "breads", img: "buns", price: 240, desc: "Soft white rolls, brushed with butter." },
  { name: "Garlic bread", cat: "breads", img: "baguette", price: 420, desc: "Baguette with garlic herb butter. Bake for 8 minutes at home." },
  // cookies & biscuits
  { name: "Chocolate chip cookies, 6 pcs", cat: "cookies-biscuits", img: "cookies", price: 750, desc: "Chewy centres, crisp edges, Belgian chocolate chunks." },
  { name: "Nankhatai, 250 g", cat: "cookies-biscuits", img: "cookies", price: 450, desc: "Traditional desi ghee shortbread with cardamom and pistachio." },
  { name: "Zeera biscuits, 400 g", cat: "cookies-biscuits", img: "cookies", price: 520, desc: "Flaky cumin biscuits, made for dunking in chai." },
  { name: "Fudge brownies, 4 pcs", cat: "cookies-biscuits", img: "brownie", price: 1000, desc: "Dense dark chocolate brownies with a crackly top." },
  { name: "Walnut brownies, 4 pcs", cat: "cookies-biscuits", img: "brownie", price: 1100, desc: "Fudgy brownies loaded with toasted walnuts." },
  { name: "French macarons, box of 6", cat: "cookies-biscuits", img: "macaron", price: 1350, desc: "Pistachio, raspberry, salted caramel and chocolate." },
  // savoury
  { name: "Chicken patties, 4 pcs", cat: "savoury", img: "puff", price: 560, desc: "Puff pastry with spiced chicken filling. Warm in the oven for best results." },
  { name: "Chicken tikka pizza slice, 2 pcs", cat: "savoury", img: "pizza", price: 700, desc: "Thick-crust slices with tikka chicken, onion and mozzarella." },
  { name: "Club sandwich", cat: "savoury", img: "sandwich", price: 650, desc: "Triple-decker with chicken, egg, cheese and lettuce. Made this afternoon." },
  { name: "Chicken & mushroom quiche", cat: "savoury", img: "quiche", price: 1300, desc: "Shortcrust tart filled with chicken, mushrooms and cheddar custard. Serves 4." },
  { name: "Grilled chicken panini", cat: "savoury", img: "sandwich", price: 720, desc: "Ciabatta with grilled chicken, pesto and cheese." },
  { name: "Spinach & cheese quiche slice, 2 pcs", cat: "savoury", img: "quiche", price: 760, desc: "Buttery pastry, spinach, feta and egg custard." },
  // snacks
  { name: "Vegetable samosas, 6 pcs", cat: "snacks", img: "samosa", price: 360, desc: "Crisp pastry with spiced potato and peas. Fry or air-fry to re-crisp." },
  { name: "Chicken samosas, 6 pcs", cat: "snacks", img: "samosa", price: 480, desc: "Minced chicken samosas with green chilli and coriander." },
  { name: "Cake rusk, 400 g", cat: "snacks", img: "cookies", price: 520, desc: "Double-baked cake slices, the perfect chai companion." },
  { name: "Chocolate chip muffins, 4 pcs", cat: "snacks", img: "muffin", price: 800, desc: "Domed vanilla muffins studded with chocolate chips." },
  { name: "Banana walnut muffins, 4 pcs", cat: "snacks", img: "muffin", price: 760, desc: "Made with ripe bananas and toasted walnuts." },
  { name: "Vegetable puffs, 4 pcs", cat: "snacks", img: "puff", price: 400, desc: "Flaky puffs with masala vegetable filling." },
];

type BakeryDef = {
  name: string; slug: string; email: string; owner: string; tagline: string; description: string; city: string; area: string;
  address: string; phone: string; pickupStart: string; pickupEnd: string; rating: string; ratingCount: number;
  featured: boolean; priceFactor: number; picks: string[];
};

const BAKERIES: BakeryDef[] = [
  {
    name: "Gourmet Bakers", slug: "gourmet-bakers", email: "gourmet@freshsave.pk", owner: "Imran Siddiqui",
    tagline: "Lahore's everyday bakery, since 1988",
    description: "Cakes, breads and savouries baked across Lahore every morning. Unsold counter stock is listed here each afternoon.",
    city: "Lahore", area: "Gulberg III", address: "Main Boulevard, Gulberg III, Lahore", phone: "042-35761000",
    pickupStart: "16:00", pickupEnd: "23:30", rating: "4.5", ratingCount: 2140, featured: true, priceFactor: 0.9,
    picks: ["Chocolate fudge cake, 2 lb", "Pineapple cream cake, 2 lb", "Plain sponge tea cake", "Assorted pastries, box of 6", "Glazed donuts, 6 pcs", "Milky bread, large", "Whole wheat brown bread", "Nankhatai, 250 g", "Zeera biscuits, 400 g", "Chicken patties, 4 pcs", "Chicken tikka pizza slice, 2 pcs", "Cake rusk, 400 g", "Chicken samosas, 6 pcs"],
  },
  {
    name: "Tehzeeb Bakers", slug: "tehzeeb-bakers", email: "tehzeeb@freshsave.pk", owner: "Farhan Qazi",
    tagline: "Rawalpindi and Islamabad's favourite since 1968",
    description: "Known for fresh cream cakes, chicken patties and club sandwiches. Pickup from our Blue Area branch.",
    city: "Islamabad", area: "Blue Area", address: "Jinnah Avenue, Blue Area, Islamabad", phone: "051-2271234",
    pickupStart: "17:00", pickupEnd: "23:00", rating: "4.7", ratingCount: 1835, featured: true, priceFactor: 0.95,
    picks: ["Black forest cake, 2 lb", "Fresh strawberry cream cake, 2 lb", "Red velvet cake, 1 lb", "Cream puffs, 6 pcs", "Chocolate éclairs, box of 4", "Dinner rolls, pack of 6", "Milky bread, large", "Nankhatai, 250 g", "Chicken patties, 4 pcs", "Club sandwich", "Vegetable samosas, 6 pcs", "Vegetable puffs, 4 pcs"],
  },
  {
    name: "Layers Bakeshop", slug: "layers-bakeshop", email: "layers@freshsave.pk", owner: "Mahnoor Aziz",
    tagline: "Celebration cakes and indulgent bakes",
    description: "Layered cakes, cheesecakes and brownies. Today's unsold slices and whole cakes go up here from 5 pm.",
    city: "Karachi", area: "Clifton", address: "Block 5, Clifton, Karachi", phone: "021-35865100",
    pickupStart: "17:00", pickupEnd: "00:00", rating: "4.6", ratingCount: 1290, featured: true, priceFactor: 1.1,
    picks: ["Lotus Biscoff cheesecake, 1 lb", "Blueberry cheesecake slice, 2 pcs", "Chocolate fudge cake, 2 lb", "Red velvet cake, 1 lb", "Red velvet cupcakes, 4 pcs", "Cinnamon rolls, 4 pcs", "Fudge brownies, 4 pcs", "Walnut brownies, 4 pcs", "Chocolate chip cookies, 6 pcs", "French macarons, box of 6", "Chocolate chip muffins, 4 pcs", "Grilled chicken panini"],
  },
  {
    name: "Bread & Beyond", slug: "bread-and-beyond", email: "breadbeyond@freshsave.pk", owner: "Omar Javed",
    tagline: "Artisan breads, slow-fermented",
    description: "Sourdough, baguettes and viennoiserie from our Lahore bakehouse. Day-old loaves at rescue prices.",
    city: "Lahore", area: "DHA Phase 6", address: "Main Boulevard, DHA Phase 6, Lahore", phone: "042-37189900",
    pickupStart: "15:00", pickupEnd: "22:00", rating: "4.4", ratingCount: 864, featured: false, priceFactor: 1.05,
    picks: ["Sourdough country loaf", "French baguette, 2 pcs", "Multigrain sandwich loaf", "Garlic bread", "Butter croissants, 4 pcs", "Almond croissant", "Cinnamon rolls, 4 pcs", "Chicken & mushroom quiche", "Spinach & cheese quiche slice, 2 pcs", "Grilled chicken panini", "Banana walnut muffins, 4 pcs", "Chocolate chip cookies, 6 pcs"],
  },
  {
    name: "Delizia", slug: "delizia", email: "delizia@freshsave.pk", owner: "Kamran Shaikh",
    tagline: "Karachi's neighbourhood bakery",
    description: "Pastries, donuts and tea-time savouries from Bahadurabad. Evening surplus listed daily.",
    city: "Karachi", area: "Bahadurabad", address: "Alamgir Road, Bahadurabad, Karachi", phone: "021-34931122",
    pickupStart: "16:30", pickupEnd: "23:00", rating: "4.3", ratingCount: 972, featured: false, priceFactor: 0.85,
    picks: ["Pineapple cream cake, 2 lb", "Black forest cake, 2 lb", "Glazed donuts, 6 pcs", "Assorted pastries, box of 6", "Chocolate éclairs, box of 4", "Milky bread, large", "Dinner rolls, pack of 6", "Zeera biscuits, 400 g", "Chicken patties, 4 pcs", "Chicken tikka pizza slice, 2 pcs", "Chicken samosas, 6 pcs", "Cake rusk, 400 g"],
  },
];

const PENDING = {
  name: "Crust & Crumb", slug: "crust-and-crumb", email: "crustcrumb@freshsave.pk", owner: "Hira Baig",
  tagline: "Small-batch bakes from F-10", description: "A home-grown bakery specialising in banana bread and brownies.",
  city: "Islamabad", area: "F-10 Markaz", address: "F-10 Markaz, Islamabad", phone: "0333-5550199",
};

const CUSTOMERS = [
  { name: "Ayesha Malik", email: "ayesha@freshsave.pk", phone: "0300-4412345", city: "Lahore" },
  { name: "Bilal Ahmed", email: "bilal@freshsave.pk", phone: "0321-2298765", city: "Karachi" },
  { name: "Sana Qureshi", email: "sana@freshsave.pk", phone: "0345-5123987", city: "Islamabad" },
  { name: "Hamza Riaz", email: "hamza@example.pk", phone: "0301-4567890", city: "Lahore" },
  { name: "Fatima Noor", email: "fatima@example.pk", phone: "0312-7788990", city: "Karachi" },
  { name: "Usman Tariq", email: "usman@example.pk", phone: "0333-1122334", city: "Islamabad" },
];

// deterministic pseudo-random so seeds are reproducible
let seedState = 20261201;
const rand = () => ((seedState = (seedState * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
const roundTo = (n: number, step: number) => Math.round(n / step) * step;

export async function seedDatabase(db: NodePgDatabase<typeof schema> = defaultDb) {
  const t0 = Date.now();
  console.log("Resetting tables…");
  await db.execute(sql`truncate table order_items, orders, favourites, images, products, categories, bakeries, sessions, settings, users restart identity cascade`);

  const [custHash, bakeHash, adminHash] = await Promise.all([
    bcrypt.hash("customer123", 10), bcrypt.hash("bakery123", 10), bcrypt.hash("admin123", 10),
  ]);

  await db.insert(users).values({ email: "admin@freshsave.pk", passwordHash: adminHash, name: "FreshSave Admin", role: "admin", phone: "0300-0000000" });
  const custRows = await db.insert(users).values(CUSTOMERS.map((c, i) => ({
    ...c, passwordHash: custHash, role: "customer" as const,
    createdAt: new Date(Date.now() - (60 - i * 7) * 86400_000),
  }))).returning();

  const cats = await db.insert(categories).values([
    { name: "Cakes", slug: "cakes", sort: 1 },
    { name: "Pastries", slug: "pastries", sort: 2 },
    { name: "Breads", slug: "breads", sort: 3 },
    { name: "Cookies & Biscuits", slug: "cookies-biscuits", sort: 4 },
    { name: "Savoury", slug: "savoury", sort: 5 },
    { name: "Snacks", slug: "snacks", sort: 6 },
  ]).returning();
  const catId = Object.fromEntries(cats.map(c => [c.slug, c.id]));

  const now = Date.now();
  const allProducts: (typeof products.$inferSelect)[] = [];
  const bakeryRows: (typeof bakeries.$inferSelect)[] = [];

  for (const [bi, b] of BAKERIES.entries()) {
    const [owner] = await db.insert(users).values({ email: b.email, passwordHash: bakeHash, name: b.owner, role: "bakery", phone: b.phone, city: b.city, createdAt: new Date(now - 90 * 86400_000) }).returning();
    const [bakery] = await db.insert(bakeries).values({
      ownerId: owner.id, name: b.name, slug: b.slug, tagline: b.tagline, description: b.description, city: b.city, area: b.area,
      address: b.address, phone: b.phone, pickupStart: b.pickupStart, pickupEnd: b.pickupEnd, coverImage: COVERS[bi],
      rating: b.rating, ratingCount: b.ratingCount, status: "approved", featured: b.featured, createdAt: new Date(now - 90 * 86400_000),
    }).returning();
    bakeryRows.push(bakery);

    const rows = b.picks.map((name, i) => {
      const t = CATALOGUE.find(c => c.name === name);
      if (!t) throw new Error(`Unknown catalogue item ${name}`);
      const original = roundTo(t.price * b.priceFactor, 10);
      const pct = between(25, 60);
      const discount = roundTo(original * (1 - pct / 100), 10);
      // spread expiry across all four windows: ~25% each, 1–36 hours out
      const bucket = i % 4;
      const hours = [between(1, 5), between(6, 12), between(13, 23), between(25, 35)][bucket];
      const expiresAt = new Date(now + hours * 3600_000 + between(0, 59) * 60_000);
      const images = IMG[t.img];
      return {
        bakeryId: bakery.id, categoryId: catId[t.cat], name: t.name, description: t.desc,
        imageUrl: images[(i + bi) % images.length], originalPrice: original, discountPrice: discount,
        quantity: between(3, 14), expiresAt, isDemo: true, soldCount: 0,
        createdAt: new Date(now - between(1, 6) * 3600_000),
      };
    });
    allProducts.push(...await db.insert(products).values(rows).returning());
  }

  // a pending registration for the admin approval workflow
  const [pendingOwner] = await db.insert(users).values({ email: PENDING.email, passwordHash: bakeHash, name: PENDING.owner, role: "bakery", phone: PENDING.phone, city: PENDING.city }).returning();
  await db.insert(bakeries).values({ ...PENDING, ownerId: pendingOwner.id, status: "pending", coverImage: COVERS[5] });

  // sample orders over the past 14 days
  console.log("Creating sample orders…");
  const statusesPast = ["completed", "completed", "completed", "completed", "completed", "cancelled"] as const;
  let codeN = 0;
  const code = () => "FS-" + (++codeN).toString(36).toUpperCase().padStart(3, "0") + "K" + between(100, 999);
  const soldByProduct = new Map<number, number>();

  for (let n = 0; n < 64; n++) {
    const daysAgo = n < 8 ? 0 : between(1, 13);
    const customer = n < 8 ? custRows[n % 3] : pick(custRows);
    const bakery = n < 8 ? bakeryRows[n % bakeryRows.length] : pick(bakeryRows);
    const bp = allProducts.filter(p => p.bakeryId === bakery.id);
    const items = Array.from(new Set(Array.from({ length: between(1, 3) }, () => pick(bp))));
    const lines = items.map(p => ({ p, q: between(1, 2) }));
    const subtotal = lines.reduce((s, l) => s + l.p.discountPrice * l.q, 0);
    const originalTotal = lines.reduce((s, l) => s + l.p.originalPrice * l.q, 0);
    const status = n < 8 ? (["pending", "pending", "confirmed", "confirmed", "ready", "ready", "completed", "cancelled"] as const)[n] : pick([...statusesPast]);
    const method = rand() < 0.55 ? "cash" as const : "card" as const;
    const created = new Date(now - daysAgo * 86400_000 - between(0, 5) * 3600_000 - between(0, 59) * 60_000);
    const paid = method === "card" ? (status === "cancelled" ? "refunded" : "paid") : status === "completed" ? "paid" : "unpaid";
    const [o] = await db.insert(orders).values({
      code: code(), customerId: customer.id, bakeryId: bakery.id, status, paymentMethod: method, paymentStatus: paid,
      paymentRef: method === "card" ? `SIM-${between(100000, 999999)}` : null,
      subtotal, originalTotal, platformDiscount: 0, total: subtotal,
      pickupName: customer.name, pickupPhone: customer.phone!, createdAt: created, updatedAt: created,
      cancelReason: status === "cancelled" ? "Customer could not make the pickup window" : null,
    }).returning();
    await db.insert(orderItems).values(lines.map(l => ({
      orderId: o.id, productId: l.p.id, name: l.p.name, imageUrl: l.p.imageUrl, unitPrice: l.p.discountPrice, originalPrice: l.p.originalPrice, quantity: l.q,
    })));
    if (status !== "cancelled") for (const l of lines) soldByProduct.set(l.p.id, (soldByProduct.get(l.p.id) ?? 0) + l.q);
  }
  for (const [id, sold] of soldByProduct) {
    await db.execute(sql`update products set sold_count = ${sold} where id = ${id}`);
  }

  // favourites for the demo customers
  const favs = custRows.slice(0, 3).flatMap((c, i) => allProducts.filter((_, j) => (j + i) % 9 === 0).slice(0, 4).map(p => ({ userId: c.id, productId: p.id })));
  await db.insert(favourites).values(favs);

  await db.insert(settings).values([
    { key: "campaign", value: { enabled: true, percent: 10, minOrder: 2000, label: "Rescue week: extra 10% off orders over Rs 2,000" } },
    { key: "listing_rules", value: { minDiscount: 20, maxHoursAhead: 48 } },
    { key: "demo_renewed_at", value: { at: Date.now() } },
  ]);

  console.log(`Seeded ${allProducts.length} products across ${bakeryRows.length} bakeries in ${((Date.now() - t0) / 1000).toFixed(1)}s.`);
}

if (process.argv[1]?.endsWith("seed.ts")) {
  seedDatabase().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
}

/**
 * Seed script — creates the admin account, supported games, and sample packages.
 * Safe to re-run: uses upsert/insert-if-not-exists patterns.
 *
 * Usage:
 *   pnpm --filter @workspace/scripts run seed
 */

import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import {
  db,
  usersTable,
  walletsTable,
  gamesTable,
  packagesTable,
  settingsTable,
  paymentMethodsTable,
} from "@workspace/db";

// ---------------------------------------------------------------------------
// Admin account
// ---------------------------------------------------------------------------
async function seedAdmin() {
  const email = "admin@gamecharge.com";
  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (existing.length > 0) {
    console.log("✓ Admin already exists — skipping");
    return;
  }

  const passwordHash = await bcrypt.hash("admin123", 12);
  const [admin] = await db
    .insert(usersTable)
    .values({
      username: "admin",
      email,
      passwordHash,
      fullName: "مدير النظام",
      role: "admin",
      isActive: true,
    })
    .returning();

  await db.insert(walletsTable).values({ userId: admin.id, balance: "0.00" });
  console.log(`✓ Admin created  →  ${email} / admin123`);
}

// ---------------------------------------------------------------------------
// Games + packages
// ---------------------------------------------------------------------------
interface PackageSeed {
  name: string;
  amount: string;
  price: number;
  currency: "USD" | "SYP";
  priceUsd?: number;
  priceSyp?: number;
  originalPrice?: number;
  description?: string;
}

interface GameSeed {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  playerIdLabel: string;
  serverIdLabel: string | null;
  requiresServerId: boolean;
  requiredFields: string[];
  packages: PackageSeed[];
}

// Exchange rate used for seed (admin can change later)
const SEED_RATE = 14500;

function usd(price: number) {
  return { priceUsd: price, priceSyp: Math.round(price * SEED_RATE) };
}

const GAMES: GameSeed[] = [
  {
    name: "PUBG Mobile",
    slug: "pubg-mobile",
    description: "شحن UC لـ PUBG Mobile — العملة الرسمية داخل اللعبة",
    imageUrl: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=80",
    playerIdLabel: "Player ID",
    serverIdLabel: null,
    requiresServerId: false,
    requiredFields: ["playerId"],
    packages: [
      { name: "60 UC",   amount: "60 UC",   price: 15,  currency: "USD", ...usd(15),  originalPrice: 18 },
      { name: "325 UC",  amount: "325 UC",  price: 50,  currency: "USD", ...usd(50),  originalPrice: 60 },
      { name: "660 UC",  amount: "660 UC",  price: 99,  currency: "USD", ...usd(99),  originalPrice: 120 },
      { name: "1800 UC", amount: "1800 UC", price: 250, currency: "USD", ...usd(250), originalPrice: 300 },
      { name: "3850 UC", amount: "3850 UC", price: 490, currency: "USD", ...usd(490), originalPrice: 600 },
      { name: "8100 UC", amount: "8100 UC", price: 990, currency: "USD", ...usd(990), originalPrice: 1200 },
    ],
  },
  {
    name: "Free Fire",
    slug: "free-fire",
    description: "شحن Diamond لـ Garena Free Fire",
    imageUrl: "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=800&auto=format&fit=crop&q=80",
    playerIdLabel: "Player ID",
    serverIdLabel: null,
    requiresServerId: false,
    requiredFields: ["playerId"],
    packages: [
      { name: "100 Diamond",  amount: "100 Diamond",  price: 20,  currency: "USD", ...usd(20) },
      { name: "310 Diamond",  amount: "310 Diamond",  price: 50,  currency: "USD", ...usd(50),  originalPrice: 62 },
      { name: "520 Diamond",  amount: "520 Diamond",  price: 80,  currency: "USD", ...usd(80),  originalPrice: 100 },
      { name: "1060 Diamond", amount: "1060 Diamond", price: 150, currency: "USD", ...usd(150), originalPrice: 185 },
      { name: "2180 Diamond", amount: "2180 Diamond", price: 290, currency: "USD", ...usd(290), originalPrice: 360 },
      { name: "5600 Diamond", amount: "5600 Diamond", price: 700, currency: "USD", ...usd(700), originalPrice: 870 },
    ],
  },
  {
    name: "Mobile Legends",
    slug: "mobile-legends",
    description: "شحن Diamond لـ Mobile Legends: Bang Bang",
    imageUrl: "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=80",
    playerIdLabel: "User ID",
    serverIdLabel: "Zone ID",
    requiresServerId: true,
    requiredFields: ["playerId", "serverId"],
    packages: [
      { name: "86 Diamonds",   amount: "86 Diamonds",   price: 15,  currency: "USD", ...usd(15) },
      { name: "172 Diamonds",  amount: "172 Diamonds",  price: 28,  currency: "USD", ...usd(28) },
      { name: "257 Diamonds",  amount: "257 Diamonds",  price: 40,  currency: "USD", ...usd(40),  originalPrice: 48 },
      { name: "706 Diamonds",  amount: "706 Diamonds",  price: 99,  currency: "USD", ...usd(99),  originalPrice: 120 },
      { name: "2195 Diamonds", amount: "2195 Diamonds", price: 290, currency: "USD", ...usd(290), originalPrice: 350 },
      { name: "5532 Diamonds", amount: "5532 Diamonds", price: 690, currency: "USD", ...usd(690), originalPrice: 840 },
    ],
  },
  {
    name: "eFootball",
    slug: "efootball",
    description: "شحن eFootball Coins لـ Konami eFootball",
    imageUrl: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&auto=format&fit=crop&q=80",
    playerIdLabel: "Konami ID",
    serverIdLabel: null,
    requiresServerId: false,
    requiredFields: ["playerId"],
    packages: [
      { name: "200 Coins",  amount: "200 Coins",  price: 20,  currency: "USD", ...usd(20) },
      { name: "500 Coins",  amount: "500 Coins",  price: 45,  currency: "USD", ...usd(45),  originalPrice: 55 },
      { name: "1000 Coins", amount: "1000 Coins", price: 80,  currency: "USD", ...usd(80),  originalPrice: 100 },
      { name: "2000 Coins", amount: "2000 Coins", price: 150, currency: "USD", ...usd(150), originalPrice: 185 },
      { name: "5000 Coins", amount: "5000 Coins", price: 350, currency: "USD", ...usd(350), originalPrice: 430 },
    ],
  },
  {
    name: "Joker",
    slug: "joker",
    description: "بطاقات Joker للشحن في منصات الألعاب المتعددة",
    imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&auto=format&fit=crop&q=80",
    playerIdLabel: "رمز البطاقة / Account ID",
    serverIdLabel: null,
    requiresServerId: false,
    requiredFields: ["playerId"],
    packages: [
      { name: "بطاقة 500",  amount: "500 نقطة",  price: 500000,  currency: "SYP", priceUsd: 34,   priceSyp: 500000 },
      { name: "بطاقة 1000", amount: "1000 نقطة", price: 1000000, currency: "SYP", priceUsd: 69,   priceSyp: 1000000 },
      { name: "بطاقة 2000", amount: "2000 نقطة", price: 2000000, currency: "SYP", priceUsd: 138,  priceSyp: 2000000 },
      { name: "بطاقة 5000", amount: "5000 نقطة", price: 5000000, currency: "SYP", priceUsd: 345,  priceSyp: 5000000 },
    ],
  },
];

async function seedGames() {
  for (const gameSeed of GAMES) {
    // Upsert game by slug
    const existing = await db
      .select()
      .from(gamesTable)
      .where(eq(gamesTable.slug, gameSeed.slug))
      .limit(1);

    let gameId: number;

    if (existing.length > 0) {
      gameId = existing[0].id;
      await db
        .update(gamesTable)
        .set({
          name: gameSeed.name,
          description: gameSeed.description,
          imageUrl: gameSeed.imageUrl,
          playerIdLabel: gameSeed.playerIdLabel,
          serverIdLabel: gameSeed.serverIdLabel,
          requiresServerId: gameSeed.requiresServerId,
          requiredFields: gameSeed.requiredFields,
          updatedAt: new Date(),
        })
        .where(eq(gamesTable.id, gameId));
      console.log(`✓ Game "${gameSeed.name}" already exists — settings updated`);
    } else {
      const [game] = await db
        .insert(gamesTable)
        .values({
          name: gameSeed.name,
          slug: gameSeed.slug,
          description: gameSeed.description,
          imageUrl: gameSeed.imageUrl,
          playerIdLabel: gameSeed.playerIdLabel,
          serverIdLabel: gameSeed.serverIdLabel,
          requiresServerId: gameSeed.requiresServerId,
          requiredFields: gameSeed.requiredFields,
        })
        .returning();

      gameId = game.id;
      console.log(`✓ Game "${gameSeed.name}" created`);
    }

    // Insert packages only if the game had none
    const existingPackages = await db
      .select()
      .from(packagesTable)
      .where(eq(packagesTable.gameId, gameId))
      .limit(1);

    if (existingPackages.length > 0) {
      console.log(`  └─ Packages for "${gameSeed.name}" already exist — skipping`);
      continue;
    }

    for (const pkg of gameSeed.packages) {
      await (db.insert(packagesTable) as any).values({
        gameId,
        name: pkg.name,
        amount: pkg.amount,
        price: String(pkg.price),
        currency: pkg.currency,
        priceUsd: pkg.priceUsd != null ? String(pkg.priceUsd) : null,
        priceSyp: pkg.priceSyp != null ? String(pkg.priceSyp) : null,
        originalPrice: pkg.originalPrice != null ? String(pkg.originalPrice) : null,
        description: pkg.description ?? null,
      });
    }

    console.log(`  └─ ${gameSeed.packages.length} packages created for "${gameSeed.name}"`);
  }
}

// ---------------------------------------------------------------------------
// Deposit settings + payment methods
// ---------------------------------------------------------------------------
async function seedDepositConfiguration() {
  const settings = [
    { key: "exchange_rate", value: "14500" },
    { key: "min_deposit_usd", value: "0" },   // 0 = no minimum (admin can set from dashboard)
    { key: "min_deposit_syp", value: "0" },
  ];

  for (const setting of settings) {
    const existing = await db
      .select()
      .from(settingsTable)
      .where(eq(settingsTable.key, setting.key))
      .limit(1);

    if (existing.length > 0) {
      console.log(`✓ Setting "${setting.key}" already exists — skipping`);
      continue;
    }

    await db.insert(settingsTable).values(setting);
    console.log(`✓ Setting "${setting.key}" created`);
  }

  const paymentMethods = [
    {
      slug: "syriatel_cash",
      name: "سيريتل كاش",
      accountNumber: "يُضاف من لوحة الإدارة",
      instructions: "قم بالتحويل عبر تطبيق سيريتل كاش، ثم احفظ رمز التحويل وارفعه مع طلبك.",
      currency: "SYP",
      supportsBothCurrencies: false,
    },
    {
      slug: "sham_cash",
      name: "شام كاش",
      accountNumber: "يُضاف من لوحة الإدارة",
      instructions: "أرسل المبلغ عبر شام كاش على الرقم أعلاه، ثم ارفع صورة الإيصال مع اختيار العملة المناسبة.",
      currency: "SYP",
      supportsBothCurrencies: true,
    },
  ];

  for (const method of paymentMethods) {
    const existing = await db
      .select()
      .from(paymentMethodsTable)
      .where(eq(paymentMethodsTable.slug, method.slug))
      .limit(1);

    if (existing.length > 0) {
      // Update supportsBothCurrencies and instructions
      await (db.update(paymentMethodsTable) as any)
        .set({
          instructions: method.instructions,
          supportsBothCurrencies: method.supportsBothCurrencies,
          updatedAt: new Date(),
        })
        .where(eq(paymentMethodsTable.slug, method.slug));
      console.log(`✓ Payment method "${method.slug}" updated`);
      continue;
    }

    await (db.insert(paymentMethodsTable) as any).values({
      ...method,
      isActive: false, // Admin must add account number and activate
    });
    console.log(`✓ Payment method "${method.name}" created inactive — account details required`);
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  console.log("\n🌱 Starting seed...\n");

  await seedAdmin();
  await seedGames();
  await seedDepositConfiguration();

  console.log("\n✅ Seed complete\n");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});

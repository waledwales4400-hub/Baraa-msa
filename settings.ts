import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, settingsTable, paymentMethodsTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/auth";

const router: IRouter = Router();

/** Default settings seeded if not found in DB */
const DEFAULTS: Record<string, string> = {
  exchange_rate: "14500",
  min_deposit_usd: "5",
  min_deposit_syp: "70000",
  contact_phone: "",
  contact_email: "",
  contact_address: "",
};

async function getSetting(key: string): Promise<string> {
  const [row] = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, key))
    .limit(1);
  return row?.value ?? DEFAULTS[key] ?? "";
}

// GET /settings  — public: exchange rate, min deposits, active payment methods
router.get("/settings", async (_req, res): Promise<void> => {
  const [exchangeRate, minDepositUsd, minDepositSyp] = await Promise.all([
    getSetting("exchange_rate"),
    getSetting("min_deposit_usd"),
    getSetting("min_deposit_syp"),
  ]);

  const paymentMethods = await db
    .select()
    .from(paymentMethodsTable)
    .where(eq(paymentMethodsTable.isActive, true))
    .orderBy(paymentMethodsTable.sortOrder);

  res.json({
    exchangeRate: Number(exchangeRate),
    minDepositUsd: Number(minDepositUsd),
    minDepositSyp: Number(minDepositSyp),
    paymentMethods: paymentMethods.map((m) => ({
      id: m.id,
      slug: m.slug,
      name: m.name,
      accountNumber: m.accountNumber,
      instructions: m.instructions,
      currency: m.currency,
      supportsBothCurrencies: m.supportsBothCurrencies,
      sortOrder: m.sortOrder,
    })),
  });
});

// GET /admin/settings — full settings for admin
router.get("/admin/settings", requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db.select().from(settingsTable);
  const map: Record<string, string> = { ...DEFAULTS };
  for (const row of rows) map[row.key] = row.value;
  res.json(map);
});

// PATCH /admin/settings — upsert one setting key
router.patch("/admin/settings", requireAdmin, async (req, res): Promise<void> => {
  const { key, value } = req.body as { key?: string; value?: string };
  if (!key || value === undefined) {
    res.status(400).json({ error: "key و value مطلوبان" });
    return;
  }
  await db
    .insert(settingsTable)
    .values({ key, value })
    .onConflictDoUpdate({ target: settingsTable.key, set: { value, updatedAt: new Date() } });
  res.json({ key, value });
});

export default router;

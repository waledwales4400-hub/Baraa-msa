import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, walletsTable, transactionsTable, settingsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

async function getExchangeRate(): Promise<number> {
  const [row] = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, "exchange_rate"))
    .limit(1);
  return Number(row?.value ?? "14500");
}

// GET /wallet
router.get("/wallet", requireAuth, async (req, res): Promise<void> => {
  const [wallet] = await db
    .select()
    .from(walletsTable)
    .where(eq(walletsTable.userId, req.session.userId!))
    .limit(1);

  if (!wallet) {
    res.status(404).json({ error: "المحفظة غير موجودة" });
    return;
  }

  const exchangeRate = await getExchangeRate();

  res.json({
    id: wallet.id,
    userId: wallet.userId,
    balance: wallet.balance,
    balanceSyp: wallet.balanceSyp,
    exchangeRate,
  });
});

// GET /wallet/transactions
router.get("/wallet/transactions", requireAuth, async (req, res): Promise<void> => {
  const txs = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.userId, req.session.userId!))
    .orderBy(desc(transactionsTable.createdAt))
    .limit(100);

  res.json(
    txs.map((t) => ({
      id: t.id,
      userId: t.userId,
      type: t.type,
      amount: t.amount,
       currency: t.currency,
      description: t.description,
      referenceType: t.referenceType,
      referenceId: t.referenceId,
      createdAt: t.createdAt.toISOString(),
    })),
  );
});

export default router;

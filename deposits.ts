import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, depositsTable, usersTable, notificationsTable, paymentMethodsTable } from "@workspace/db";
import { GetDepositParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { upload, fileToUrl } from "../lib/upload";

const router: IRouter = Router();

function formatDeposit(d: typeof depositsTable.$inferSelect, username?: string) {
  return {
    id: d.id,
    userId: d.userId,
    username: username ?? "",
    amount: d.amount,
    currency: d.currency,
    paymentMethod: d.paymentMethod,
    paymentMethodId: d.paymentMethodId,
    proofImageUrl: d.proofImageUrl,
    transferCode: d.transferCode,
    status: d.status,
    notes: d.notes,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  };
}

// GET /deposits
router.get("/deposits", requireAuth, async (req, res): Promise<void> => {
  const deposits = await db
    .select()
    .from(depositsTable)
    .where(eq(depositsTable.userId, req.session.userId!))
    .orderBy(desc(depositsTable.createdAt))
    .limit(50);

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.session.userId!)).limit(1);
  res.json(deposits.map((d) => formatDeposit(d, user?.username)));
});

// POST /deposits — multipart/form-data
router.post(
  "/deposits",
  requireAuth,
  upload.single("proofImage"),
  async (req, res): Promise<void> => {
    const amount = parseFloat(req.body.amount);
    const paymentMethodId = req.body.paymentMethodId ? parseInt(req.body.paymentMethodId, 10) : undefined;
    const currency: string = req.body.currency === "SYP" ? "SYP" : "USD";
    const transferCode: string | undefined = req.body.transferCode || undefined;

    if (!amount || amount <= 0) {
      res.status(400).json({ error: "المبلغ يجب أن يكون أكبر من صفر" });
      return;
    }

    // Resolve payment method info
    let paymentMethodSlug = req.body.paymentMethod as string | undefined;
    let resolvedMethodId: number | undefined = paymentMethodId;

    if (paymentMethodId) {
      const [pm] = await db
        .select()
        .from(paymentMethodsTable)
        .where(eq(paymentMethodsTable.id, paymentMethodId))
        .limit(1);
      if (!pm || !pm.isActive) {
        res.status(400).json({ error: "طريقة الدفع غير متاحة" });
        return;
      }
      if (pm.currency !== currency) {
        res.status(400).json({ error: `طريقة الدفع لا تدعم عملة ${currency}` });
        return;
      }
      paymentMethodSlug = pm.slug;
      resolvedMethodId = pm.id;
    }

    if (!paymentMethodSlug) {
      res.status(400).json({ error: "طريقة الدفع مطلوبة" });
      return;
    }

    // Handle uploaded proof image
    let proofImageUrl: string | undefined;
    if (req.file) {
      proofImageUrl = fileToUrl(req.file.filename);
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.session.userId!))
      .limit(1);

    const [deposit] = await db
      .insert(depositsTable)
      .values({
        userId: req.session.userId!,
        amount: String(amount),
        currency,
        paymentMethod: paymentMethodSlug,
        paymentMethodId: resolvedMethodId ?? null,
        proofImageUrl: proofImageUrl ?? null,
        transferCode: transferCode ?? null,
        status: "pending",
      })
      .returning();

    await db.insert(notificationsTable).values({
      userId: req.session.userId!,
      title: "طلب إيداع مُستلم",
      message: `تم استلام طلب إيداع بمبلغ ${amount} ${currency}. سيتم مراجعته قريباً.`,
      type: "deposit",
      relatedId: deposit.id,
    });

    res.status(201).json(formatDeposit(deposit, user?.username));
  },
);

// GET /deposits/:depositId
router.get("/deposits/:depositId", requireAuth, async (req, res): Promise<void> => {
  const params = GetDepositParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deposit] = await db
    .select()
    .from(depositsTable)
    .where(eq(depositsTable.id, params.data.depositId))
    .limit(1);

  if (!deposit || deposit.userId !== req.session.userId!) {
    res.status(404).json({ error: "الطلب غير موجود" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, deposit.userId))
    .limit(1);

  res.json(formatDeposit(deposit, user?.username));
});

export default router;

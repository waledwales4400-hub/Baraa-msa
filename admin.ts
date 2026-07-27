import { Router, type IRouter } from "express";
import { eq, desc, count, sum, sql } from "drizzle-orm";
import {
  db,
  usersTable,
  walletsTable,
  ordersTable,
  depositsTable,
  transactionsTable,
  notificationsTable,
  paymentMethodsTable,
  gamesTable,
} from "@workspace/db";
import {
  UpdateAdminUserParams,
  UpdateAdminUserBody,
  AdjustUserBalanceParams,
  AdjustUserBalanceBody,
  UpdateOrderStatusParams,
  UpdateOrderStatusBody,
  ApproveDepositParams,
  RejectDepositParams,
  RejectDepositBody,
  GetAdminOrdersQueryParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../middlewares/auth";

const router: IRouter = Router();

function formatOrder(o: typeof ordersTable.$inferSelect) {
  return {
    id: o.id,
    userId: o.userId,
    gameId: o.gameId,
    packageId: o.packageId,
    productId: o.productId,
    playerId: o.playerId,
    serverId: o.serverId,
    playerName: o.playerName,
    gameName: o.gameName,
    packageName: o.packageName,
    productName: o.productName,
    productData: o.productData,
    amount: o.amount,
    totalPrice: o.totalPrice,
    currency: o.currency,
    status: o.status,
    notes: o.notes,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}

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
    transferCode: (d as any).transferCode ?? null,
    status: d.status,
    notes: d.notes,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  };
}

function formatPaymentMethod(m: typeof paymentMethodsTable.$inferSelect) {
  return {
    id: m.id,
    slug: m.slug,
    name: m.name,
    accountNumber: m.accountNumber,
    instructions: m.instructions,
    currency: m.currency,
    supportsBothCurrencies: m.supportsBothCurrencies,
    isActive: m.isActive,
    sortOrder: m.sortOrder,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

// ─── STATS ───────────────────────────────────────────────────────────────────

router.get("/admin/stats", requireAdmin, async (_req, res): Promise<void> => {
  const [totalUsersRow] = await db.select({ count: count() }).from(usersTable);
  const [totalOrdersRow] = await db.select({ count: count() }).from(ordersTable);
  const [totalDepositsRow] = await db.select({ count: count() }).from(depositsTable);
  const [pendingDepositsRow] = await db.select({ count: count() }).from(depositsTable).where(eq(depositsTable.status, "pending"));
  const [pendingOrdersRow] = await db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.status, "pending"));
  const [salesUsdRow] = await db
    .select({ total: sum(ordersTable.totalPrice) })
    .from(ordersTable)
    .where(sql`${ordersTable.status} = 'completed' AND ${ordersTable.currency} = 'USD'`);
  const [salesSypRow] = await db
    .select({ total: sum(ordersTable.totalPrice) })
    .from(ordersTable)
    .where(sql`${ordersTable.status} = 'completed' AND ${ordersTable.currency} = 'SYP'`);
  const [completedOrdersRow] = await db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.status, "completed"));

  const recentOrders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt)).limit(5);
  const recentDeposits = await db.select().from(depositsTable).orderBy(desc(depositsTable.createdAt)).limit(5);

  const depositUserIds = [...new Set(recentDeposits.map((d) => d.userId))];
  const depositUsers =
    depositUserIds.length > 0
      ? await db.select().from(usersTable).where(sql`${usersTable.id} = ANY(ARRAY[${sql.join(depositUserIds.map((id) => sql`${id}`), sql`, `)}]::int[])`)
      : [];
  const userMap = Object.fromEntries(depositUsers.map((u) => [u.id, u.username]));

  res.json({
    totalUsers: totalUsersRow.count,
    totalOrders: totalOrdersRow.count,
    totalDeposits: totalDepositsRow.count,
    pendingDeposits: pendingDepositsRow.count,
    pendingOrders: pendingOrdersRow.count,
    completedOrders: completedOrdersRow.count,
    salesUsd: salesUsdRow.total ?? "0.00",
    salesSyp: salesSypRow.total ?? "0.00",
    recentOrders: recentOrders.map(formatOrder),
    recentDeposits: recentDeposits.map((d) => formatDeposit(d, userMap[d.userId])),
  });
});

router.get("/admin/games", requireAdmin, async (_req, res): Promise<void> => {
  const games = await db.select().from(gamesTable).orderBy(gamesTable.id);
  res.json(games.map((game) => ({
    id: game.id,
    name: game.name,
    slug: game.slug,
    description: game.description,
    imageUrl: game.imageUrl,
    playerIdLabel: game.playerIdLabel,
    serverIdLabel: game.serverIdLabel,
    requiresServerId: game.requiresServerId,
    requiredFields: game.requiredFields ?? ["playerId"],
    isActive: game.isActive,
    createdAt: game.createdAt.toISOString(),
  })));
});

// ─── USERS ───────────────────────────────────────────────────────────────────

router.get("/admin/users", requireAdmin, async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
  const wallets = await db.select().from(walletsTable);
  const walletMap = Object.fromEntries(wallets.map((w) => [w.userId, { balance: w.balance, balanceSyp: w.balanceSyp }]));

  res.json(
    users.map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      fullName: u.fullName,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
      walletBalance: walletMap[u.id]?.balance ?? null,
      walletBalanceSyp: walletMap[u.id]?.balanceSyp ?? null,
    })),
  );
});

router.patch("/admin/users/:userId", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateAdminUserParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateAdminUserBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [user] = await db.update(usersTable).set({ ...parsed.data, updatedAt: new Date() }).where(eq(usersTable.id, params.data.userId)).returning();
  if (!user) { res.status(404).json({ error: "المستخدم غير موجود" }); return; }

  res.json({ id: user.id, username: user.username, email: user.email, fullName: user.fullName, role: user.role, isActive: user.isActive, createdAt: user.createdAt.toISOString() });
});

router.post("/admin/users/:userId/adjust-balance", requireAdmin, async (req, res): Promise<void> => {
  const params = AdjustUserBalanceParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = AdjustUserBalanceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const adjustment = parsed.data.amount;
  let updated: typeof walletsTable.$inferSelect;

  await db.transaction(async (tx) => {
    const [wallet] = await tx.select().from(walletsTable).where(eq(walletsTable.userId, params.data.userId)).for("update").limit(1);
    if (!wallet) throw new Error("المحفظة غير موجودة");

    const newBalance = Math.max(0, parseFloat(wallet.balance) + adjustment).toFixed(2);
    [updated] = await tx.update(walletsTable).set({ balance: newBalance }).where(eq(walletsTable.id, wallet.id)).returning();

    await tx.insert(transactionsTable).values({
      userId: params.data.userId,
      type: adjustment >= 0 ? "credit" : "debit",
      amount: String(Math.abs(adjustment)),
        currency: "USD",
      description: parsed.data.description,
      referenceType: "adjustment",
    });
  });

  res.json({ id: updated!.id, userId: updated!.userId, balance: updated!.balance, balanceSyp: updated!.balanceSyp });
});

// ─── ORDERS ──────────────────────────────────────────────────────────────────

router.get("/admin/orders", requireAdmin, async (req, res): Promise<void> => {
  const parsed = GetAdminOrdersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const filters = [];
  if (parsed.data.status) filters.push(eq(ordersTable.status, parsed.data.status));
  if (parsed.data.gameId) filters.push(eq(ordersTable.gameId, parsed.data.gameId));
  if (parsed.data.search) {
    const search = parsed.data.search.trim();
    if (search) {
      const searchPattern = `%${search}%`;
      filters.push(sql`(
        CAST(${ordersTable.id} AS TEXT) ILIKE ${searchPattern}
        OR ${ordersTable.playerId} ILIKE ${searchPattern}
        OR ${ordersTable.gameName} ILIKE ${searchPattern}
        OR ${ordersTable.packageName} ILIKE ${searchPattern}
        OR COALESCE(${ordersTable.productName}, '') ILIKE ${searchPattern}
      )`);
    }
  }
  const orders = await db
    .select()
    .from(ordersTable)
    .where(filters.length ? sql.join(filters, sql` AND `) : undefined)
    .orderBy(desc(ordersTable.createdAt))
    .limit(200);
  res.json(orders.map(formatOrder));
});

router.patch("/admin/orders/:orderId/status", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateOrderStatusParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  let resultOrder: typeof ordersTable.$inferSelect;

  await db.transaction(async (tx) => {
    const [currentOrder] = await tx.select().from(ordersTable).where(eq(ordersTable.id, params.data.orderId)).for("update").limit(1);
    if (!currentOrder) throw new Error("NOT_FOUND");
    if (parsed.data.status === "refunded" && currentOrder.status === "refunded") throw new Error("ALREADY_REFUNDED");

    const [order] = await tx.update(ordersTable).set({ status: parsed.data.status, notes: parsed.data.notes ?? null, updatedAt: new Date() }).where(eq(ordersTable.id, params.data.orderId)).returning();
    resultOrder = order;

    if (parsed.data.status === "refunded" && currentOrder.status !== "refunded") {
      const [wallet] = await tx.select().from(walletsTable).where(eq(walletsTable.userId, order.userId)).for("update").limit(1);
      if (wallet) {
        const newBalance = (parseFloat(order.currency === "SYP" ? wallet.balanceSyp : wallet.balance) + parseFloat(order.totalPrice)).toFixed(2);
        await tx.update(walletsTable)
          .set(order.currency === "SYP" ? { balanceSyp: newBalance } : { balance: newBalance })
          .where(eq(walletsTable.id, wallet.id));
        await tx.insert(transactionsTable).values({
          userId: order.userId, type: "credit", amount: order.totalPrice,
          currency: order.currency,
          description: `استرداد طلب #${order.id} - ${order.gameName}`, referenceType: "order", referenceId: order.id,
        });
      }
    }

    const statusMessages: Record<string, string> = {
      completed: `تم إتمام طلبك #${order.id} - ${order.gameName} بنجاح`,
      failed: `فشل تنفيذ طلبك #${order.id} - ${order.gameName}`,
      refunded: `تم استرداد مبلغ طلبك #${order.id} - ${order.gameName}`,
      processing: `جاري تنفيذ طلبك #${order.id} - ${order.gameName}`,
      rejected: `تم رفض طلبك #${order.id} - ${order.gameName}`,
    };
    if (statusMessages[parsed.data.status]) {
      await tx.insert(notificationsTable).values({
        userId: order.userId, title: "تحديث حالة الطلب",
        message: statusMessages[parsed.data.status], type: "order", relatedId: order.id,
      });
    }
  }).catch((err: Error) => {
    if (err.message === "NOT_FOUND") { res.status(404).json({ error: "الطلب غير موجود" }); return; }
    if (err.message === "ALREADY_REFUNDED") { res.status(400).json({ error: "تم استرداد هذا الطلب مسبقاً" }); return; }
    throw err;
  });

  if (res.headersSent) return;
  res.json(formatOrder(resultOrder!));
});

// ─── DEPOSITS ────────────────────────────────────────────────────────────────

router.get("/admin/deposits", requireAdmin, async (_req, res): Promise<void> => {
  const deposits = await db.select().from(depositsTable).orderBy(desc(depositsTable.createdAt)).limit(200);
  const userIds = [...new Set(deposits.map((d) => d.userId))];
  const users =
    userIds.length > 0
      ? await db.select().from(usersTable).where(sql`${usersTable.id} = ANY(ARRAY[${sql.join(userIds.map((id) => sql`${id}`), sql`, `)}]::int[])`)
      : [];
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.username]));
  res.json(deposits.map((d) => formatDeposit(d, userMap[d.userId])));
});

router.patch("/admin/deposits/:depositId/approve", requireAdmin, async (req, res): Promise<void> => {
  const params = ApproveDepositParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  let updatedDeposit: typeof depositsTable.$inferSelect;
  let depositUserId: number;

  try {
    await db.transaction(async (tx) => {
      const [deposit] = await tx.select().from(depositsTable).where(eq(depositsTable.id, params.data.depositId)).for("update").limit(1);
      if (!deposit) throw new Error("NOT_FOUND");
      if (deposit.status !== "pending") throw new Error("ALREADY_PROCESSED");

      depositUserId = deposit.userId;
      [updatedDeposit] = await tx.update(depositsTable).set({ status: "approved", updatedAt: new Date() }).where(eq(depositsTable.id, deposit.id)).returning();

      const [wallet] = await tx.select().from(walletsTable).where(eq(walletsTable.userId, deposit.userId)).for("update").limit(1);
      if (wallet) {
        // Credit the correct currency bucket
        if (deposit.currency === "SYP") {
          const newBalanceSyp = (parseFloat(wallet.balanceSyp) + parseFloat(deposit.amount)).toFixed(2);
          await tx.update(walletsTable).set({ balanceSyp: newBalanceSyp }).where(eq(walletsTable.id, wallet.id));
        } else {
          const newBalance = (parseFloat(wallet.balance) + parseFloat(deposit.amount)).toFixed(2);
          await tx.update(walletsTable).set({ balance: newBalance }).where(eq(walletsTable.id, wallet.id));
        }
      }

      await tx.insert(transactionsTable).values({
        userId: deposit.userId, type: "credit", amount: deposit.amount,
         currency: deposit.currency,
        description: `إيداع رصيد - ${deposit.paymentMethod} (${deposit.currency})`,
        referenceType: "deposit", referenceId: deposit.id,
      });

      await tx.insert(notificationsTable).values({
        userId: deposit.userId,
        title: "تم قبول طلب الإيداع",
        message: `تم إضافة ${deposit.amount} ${deposit.currency} إلى رصيدك بنجاح`,
        type: "deposit", relatedId: deposit.id,
      });
    });
  } catch (err: any) {
    if (err.message === "NOT_FOUND") { res.status(404).json({ error: "طلب الإيداع غير موجود" }); return; }
    if (err.message === "ALREADY_PROCESSED") { res.status(400).json({ error: "تم معالجة هذا الطلب مسبقاً" }); return; }
    throw err;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, depositUserId!)).limit(1);
  res.json(formatDeposit(updatedDeposit!, user?.username));
});

router.patch("/admin/deposits/:depositId/reject", requireAdmin, async (req, res): Promise<void> => {
  const params = RejectDepositParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = RejectDepositBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [deposit] = await db.select().from(depositsTable).where(eq(depositsTable.id, params.data.depositId)).limit(1);
  if (!deposit) { res.status(404).json({ error: "طلب الإيداع غير موجود" }); return; }
  if (deposit.status !== "pending") { res.status(400).json({ error: "تم معالجة هذا الطلب مسبقاً" }); return; }

  const [updated] = await db.update(depositsTable).set({ status: "rejected", notes: parsed.data.notes, updatedAt: new Date() }).where(eq(depositsTable.id, deposit.id)).returning();

  await db.insert(notificationsTable).values({
    userId: deposit.userId, title: "تم رفض طلب الإيداع",
    message: `تم رفض طلب الإيداع بمبلغ ${deposit.amount} ${deposit.currency}. السبب: ${parsed.data.notes}`,
    type: "deposit", relatedId: deposit.id,
  });

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, deposit.userId)).limit(1);
  res.json(formatDeposit(updated, user?.username));
});

// ─── PAYMENT METHODS ─────────────────────────────────────────────────────────

router.get("/admin/payment-methods", requireAdmin, async (_req, res): Promise<void> => {
  const methods = await db.select().from(paymentMethodsTable).orderBy(paymentMethodsTable.sortOrder);
  res.json(methods.map(formatPaymentMethod));
});

router.post("/admin/payment-methods", requireAdmin, async (req, res): Promise<void> => {
  const { slug, name, accountNumber, instructions, currency, isActive, sortOrder } = req.body;
  if (!slug || !name || !accountNumber || !instructions) {
    res.status(400).json({ error: "slug, name, accountNumber, instructions مطلوبة" });
    return;
  }

  const [method] = await db
    .insert(paymentMethodsTable)
    .values({ slug, name, accountNumber, instructions, currency: currency ?? "SYP", isActive: isActive ?? true, sortOrder: sortOrder ?? 0 })
    .returning();
  res.status(201).json(formatPaymentMethod(method));
});

router.patch("/admin/payment-methods/:methodId", requireAdmin, async (req, res): Promise<void> => {
  const methodId = parseInt(String(req.params.methodId ?? ""), 10);
  if (isNaN(methodId)) { res.status(400).json({ error: "معرّف غير صالح" }); return; }

  const allowed = ["name", "accountNumber", "instructions", "currency", "isActive", "sortOrder", "supportsBothCurrencies"];
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const [method] = await db.update(paymentMethodsTable).set(updates).where(eq(paymentMethodsTable.id, methodId)).returning();
  if (!method) { res.status(404).json({ error: "طريقة الدفع غير موجودة" }); return; }
  res.json(formatPaymentMethod(method));
});

router.delete("/admin/payment-methods/:methodId", requireAdmin, async (req, res): Promise<void> => {
  const methodId = parseInt(String(req.params.methodId ?? ""), 10);
  if (isNaN(methodId)) { res.status(400).json({ error: "معرّف غير صالح" }); return; }

  await db.delete(paymentMethodsTable).where(eq(paymentMethodsTable.id, methodId));
  res.json({ message: "تم الحذف بنجاح" });
});

export default router;

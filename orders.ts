import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, ordersTable, packagesTable, productsTable, gamesTable, walletsTable, transactionsTable, notificationsTable } from "@workspace/db";
import { CreateOrderBody, GetOrderParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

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

// GET /orders
router.get("/orders", requireAuth, async (req, res): Promise<void> => {
  const orders = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.userId, req.session.userId!))
    .orderBy(desc(ordersTable.createdAt))
    .limit(100);

  res.json(orders.map(formatOrder));
});

// POST /orders
router.post("/orders", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { packageId, productId, playerId, serverId, productData } = parsed.data;
  if ((packageId == null) === (productId == null)) {
    res.status(400).json({ error: "يجب اختيار منتج أو باقة واحدة" });
    return;
  }

  const [pkg] = packageId != null
    ? await db.select().from(packagesTable).where(eq(packagesTable.id, packageId)).limit(1)
    : [];
  const [product] = productId != null
    ? await db.select().from(productsTable).where(eq(productsTable.id, productId)).limit(1)
    : [];
  if (packageId != null && (!pkg || !pkg.isActive)) {
    res.status(400).json({ error: "الباقة غير متاحة" });
    return;
  }
  if (productId != null && (!product || !product.isActive)) {
    res.status(400).json({ error: "المنتج غير متاح" });
    return;
  }

  const gameId = pkg?.gameId ?? product?.gameId;
  const [game] = gameId
    ? await db.select().from(gamesTable).where(eq(gamesTable.id, gameId)).limit(1)
    : [];
  if (!game || !game.isActive) {
    res.status(400).json({ error: "اللعبة غير متاحة" });
    return;
  }

  const requiredGameFields = game.requiredFields ?? ["playerId"];
  if (requiredGameFields.includes("playerId") && !playerId.trim()) {
    res.status(400).json({ error: `${game.playerIdLabel ?? "Player ID"} مطلوب` });
    return;
  }
  if ((game.requiresServerId || requiredGameFields.includes("serverId")) && (!serverId || serverId.trim() === "")) {
    res.status(400).json({ error: `${game.serverIdLabel ?? "Server ID"} مطلوب` });
    return;
  }
  const additionalGameFields = requiredGameFields.filter((field) => !["playerId", "serverId"].includes(field));
  if (additionalGameFields.some((field) => !productData?.[field]?.trim())) {
    res.status(400).json({ error: "أكمل جميع بيانات اللعبة المطلوبة" });
    return;
  }

  const price = parseFloat(pkg?.price ?? product!.price);
  const currency = product?.currency ?? pkg?.currency ?? "USD";
  const requiredFields = product?.requiredFields ?? [];
  if (product && requiredFields.some((field) => !productData?.[field]?.trim())) {
    res.status(400).json({ error: "أكمل جميع بيانات الشحن المطلوبة" });
    return;
  }
  const userId = req.session.userId!;

  let order: typeof ordersTable.$inferSelect;

  try {
    await db.transaction(async (tx) => {
      // Lock the wallet row to prevent concurrent orders from spending the same balance
      const [wallet] = await tx
        .select()
        .from(walletsTable)
        .where(eq(walletsTable.userId, userId))
        .for("update")
        .limit(1);

      if (!wallet) {
        throw new Error("المحفظة غير موجودة");
      }

       const balanceValue = currency === "SYP" ? wallet.balanceSyp : wallet.balance;
       const balance = parseFloat(balanceValue);
      if (balance < price) {
        throw new Error(`الرصيد غير كافٍ. رصيدك الحالي: ${balanceValue} ${currency}`);
      }

      // Deduct balance
      const newBalance = (balance - price).toFixed(2);
       await tx.update(walletsTable)
         .set(currency === "SYP" ? { balanceSyp: newBalance } : { balance: newBalance })
         .where(eq(walletsTable.id, wallet.id));

      // Create order
      const [newOrder] = await tx.insert(ordersTable).values({
        userId,
         gameId: game.id,
         packageId: pkg?.id ?? null,
         productId: product?.id ?? null,
        playerId: playerId.trim(),
        serverId: serverId?.trim() ?? null,
         gameName: game.name,
         packageName: pkg?.name ?? product!.name,
         productName: product?.name ?? null,
         productData: productData ?? null,
         amount: pkg?.amount ?? product!.name,
         totalPrice: product?.price ?? pkg!.price,
         currency,
        status: "pending",
      }).returning();

      order = newOrder;

      // Record transaction
      await tx.insert(transactionsTable).values({
        userId,
        type: "debit",
         amount: product?.price ?? pkg!.price,
          currency,
         description: `شحن ${game.name} - ${product?.name ?? pkg!.name} (${currency})`,
        referenceType: "order",
        referenceId: newOrder.id,
      });

      // Send notification
      await tx.insert(notificationsTable).values({
        userId,
        title: "طلب شحن جديد",
         message: `تم استلام طلبك لشحن ${game.name} - ${product?.name ?? pkg!.name}. سيتم معالجته قريباً.`,
        type: "order",
        relatedId: newOrder.id,
      });
    });
  } catch (err: any) {
    const message = err?.message ?? "حدث خطأ أثناء إنشاء الطلب";
    res.status(400).json({ error: message });
    return;
  }

  res.status(201).json(formatOrder(order!));
});

// GET /orders/:orderId
router.get("/orders/:orderId", requireAuth, async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.orderId)).limit(1);
  if (!order || order.userId !== req.session.userId!) {
    res.status(404).json({ error: "الطلب غير موجود" });
    return;
  }

  res.json(formatOrder(order));
});

export default router;

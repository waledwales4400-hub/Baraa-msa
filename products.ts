import { Router, type IRouter } from "express";
import { and, asc, eq } from "drizzle-orm";
import { db, gamesTable, productsTable } from "@workspace/db";
import {
  GetProductParams,
  GetProductsQueryParams,
  GetAdminProductsQueryParams,
  CreateProductBody,
  UpdateProductParams,
  UpdateProductBody,
  DeleteProductParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../middlewares/auth";

const router: IRouter = Router();

function formatProduct(product: typeof productsTable.$inferSelect, gameName: string) {
  return {
    id: product.id,
    gameId: product.gameId,
    gameName,
    name: product.name,
    price: product.price,
    currency: product.currency,
    isActive: product.isActive,
    requiredFields: product.requiredFields ?? [],
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

async function getGameName(gameId: number) {
  const [game] = await db.select({ name: gamesTable.name }).from(gamesTable).where(eq(gamesTable.id, gameId)).limit(1);
  return game?.name;
}

async function getProductsWithGames(activeOnly: boolean) {
  const rows = await db
    .select({ product: productsTable, gameName: gamesTable.name })
    .from(productsTable)
    .innerJoin(gamesTable, eq(productsTable.gameId, gamesTable.id))
    .where(activeOnly ? and(eq(productsTable.isActive, true), eq(gamesTable.isActive, true)) : undefined)
    .orderBy(asc(productsTable.gameId), asc(productsTable.id));

  return rows
    .map(({ product, gameName }) => formatProduct(product, gameName));
}

router.get("/products", async (req, res): Promise<void> => {
  const parsed = GetProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let products = await getProductsWithGames(true);
  if (parsed.data.gameId) {
    products = products.filter((p) => p.gameId === parsed.data.gameId);
  }
  const search = parsed.data.search?.trim().toLocaleLowerCase();
  if (search) {
    products = products.filter((p) =>
      [p.name, p.gameName, p.currency].some((v) => v.toLocaleLowerCase().includes(search)),
    );
  }
  res.json(products);
});

router.get("/products/:productId", async (req, res): Promise<void> => {
  const parsed = GetProductParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [row] = await db
    .select({ product: productsTable, gameName: gamesTable.name, gameActive: gamesTable.isActive })
    .from(productsTable)
    .innerJoin(gamesTable, eq(productsTable.gameId, gamesTable.id))
    .where(eq(productsTable.id, parsed.data.productId))
    .limit(1);

  if (!row || !row.product.isActive || !row.gameActive) {
    res.status(404).json({ error: "المنتج غير موجود" });
    return;
  }

  res.json(formatProduct(row.product, row.gameName));
});

router.get("/admin/products", requireAdmin, async (req, res): Promise<void> => {
  const parsed = GetAdminProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const products = await getProductsWithGames(false);
  const search = parsed.data.search?.trim().toLocaleLowerCase();
  res.json(search ? products.filter((product) =>
    [product.name, product.gameName, product.currency].some((value) => value.toLocaleLowerCase().includes(search)),
  ) : products);
});

router.post("/admin/products", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [game] = await db.select().from(gamesTable).where(eq(gamesTable.id, parsed.data.gameId)).limit(1);
  if (!game) {
    res.status(400).json({ error: "اللعبة غير موجودة" });
    return;
  }

  const [product] = await db.insert(productsTable).values({
    gameId: parsed.data.gameId,
    name: parsed.data.name.trim(),
    price: String(parsed.data.price),
    currency: parsed.data.currency,
    isActive: parsed.data.isActive ?? true,
    requiredFields: parsed.data.requiredFields.map((field) => field.trim()).filter(Boolean),
  }).returning();

  res.status(201).json(formatProduct(product, game.name));
});

router.patch("/admin/products/:productId", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  const parsed = UpdateProductBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.gameId !== undefined) {
    const [game] = await db.select({ id: gamesTable.id }).from(gamesTable).where(eq(gamesTable.id, parsed.data.gameId)).limit(1);
    if (!game) {
      res.status(400).json({ error: "اللعبة غير موجودة" });
      return;
    }
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.gameId !== undefined) updates.gameId = parsed.data.gameId;
  if (parsed.data.name !== undefined) updates.name = parsed.data.name.trim();
  if (parsed.data.price !== undefined) updates.price = String(parsed.data.price);
  if (parsed.data.currency !== undefined) updates.currency = parsed.data.currency;
  if (parsed.data.isActive !== undefined) updates.isActive = parsed.data.isActive;
  if (parsed.data.requiredFields !== undefined) updates.requiredFields = parsed.data.requiredFields.map((field) => field.trim()).filter(Boolean);

  const [product] = await db.update(productsTable).set(updates).where(eq(productsTable.id, params.data.productId)).returning();
  if (!product) {
    res.status(404).json({ error: "المنتج غير موجود" });
    return;
  }

  const gameName = await getGameName(product.gameId);
  res.json(formatProduct(product, gameName ?? ""));
});

router.delete("/admin/products/:productId", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  try {
    const deleted = await db.delete(productsTable).where(eq(productsTable.id, params.data.productId)).returning({ id: productsTable.id });
    if (deleted.length === 0) {
      res.status(404).json({ error: "المنتج غير موجود" });
      return;
    }
    res.json({ message: "تم حذف المنتج بنجاح" });
  } catch {
    res.status(400).json({ error: "لا يمكن حذف منتج مرتبط بطلبات سابقة. عطّله بدلاً من ذلك." });
  }
});

export default router;
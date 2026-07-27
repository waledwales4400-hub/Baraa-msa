import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, gamesTable, packagesTable } from "@workspace/db";
import {
  GetGameParams,
  CreateGameBody,
  UpdateGameBody,
  UpdateGameParams,
  DeleteGameParams,
  GetGamePackagesParams,
  CreatePackageBody,
  CreatePackageParams,
  UpdatePackageBody,
  UpdatePackageParams,
  DeletePackageParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../middlewares/auth";

const router: IRouter = Router();

// GET /games
router.get("/games", async (_req, res): Promise<void> => {
  const games = await db
    .select()
    .from(gamesTable)
    .where(eq(gamesTable.isActive, true))
    .orderBy(gamesTable.id);

  res.json(
    games.map((g) => ({
      id: g.id,
      name: g.name,
      slug: g.slug,
      description: g.description,
      imageUrl: g.imageUrl,
      playerIdLabel: g.playerIdLabel,
      serverIdLabel: g.serverIdLabel,
      requiresServerId: g.requiresServerId,
      requiredFields: g.requiredFields ?? ["playerId"],
      isActive: g.isActive,
      createdAt: g.createdAt.toISOString(),
    })),
  );
});

// POST /games (admin)
router.post("/games", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateGameBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [game] = await db.insert(gamesTable).values({
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description ?? null,
    imageUrl: parsed.data.imageUrl ?? null,
    playerIdLabel: parsed.data.playerIdLabel,
    serverIdLabel: parsed.data.serverIdLabel ?? null,
    requiresServerId: parsed.data.requiresServerId ?? false,
    requiredFields: parsed.data.requiredFields ?? ["playerId"],
  }).returning();

  res.status(201).json({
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
  });
});

// GET /games/:gameId
router.get("/games/:gameId", async (req, res): Promise<void> => {
  const params = GetGameParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [game] = await db.select().from(gamesTable).where(eq(gamesTable.id, params.data.gameId)).limit(1);
  if (!game) {
    res.status(404).json({ error: "اللعبة غير موجودة" });
    return;
  }

  const pkgs = await db
    .select()
    .from(packagesTable)
    .where(eq(packagesTable.gameId, game.id))
    .orderBy(packagesTable.price);

  res.json({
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
    packages: pkgs.map((p) => ({
      id: p.id,
      gameId: p.gameId,
      name: p.name,
      amount: p.amount,
      price: p.price,
      currency: p.currency,
      originalPrice: p.originalPrice,
      description: p.description,
      isActive: p.isActive,
      createdAt: p.createdAt.toISOString(),
    })),
  });
});

// PATCH /games/:gameId (admin)
router.patch("/games/:gameId", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateGameParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateGameBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [game] = await db
    .update(gamesTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(gamesTable.id, params.data.gameId))
    .returning();

  if (!game) {
    res.status(404).json({ error: "اللعبة غير موجودة" });
    return;
  }

  res.json({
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
  });
});

// DELETE /games/:gameId (admin)
router.delete("/games/:gameId", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteGameParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(gamesTable).where(eq(gamesTable.id, params.data.gameId));
  res.json({ message: "تم حذف اللعبة بنجاح" });
});

// GET /games/:gameId/packages
router.get("/games/:gameId/packages", async (req, res): Promise<void> => {
  const params = GetGamePackagesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const pkgs = await db
    .select()
    .from(packagesTable)
    .where(eq(packagesTable.gameId, params.data.gameId))
    .orderBy(packagesTable.price);

  res.json(
    pkgs.map((p) => ({
      id: p.id,
      gameId: p.gameId,
      name: p.name,
      amount: p.amount,
      price: p.price,
      currency: p.currency,
      priceUsd: (p as any).priceUsd ?? null,
      priceSyp: (p as any).priceSyp ?? null,
      originalPrice: p.originalPrice,
      description: p.description,
      isActive: p.isActive,
      createdAt: p.createdAt.toISOString(),
    })),
  );
});

// POST /games/:gameId/packages (admin)
router.post("/games/:gameId/packages", requireAdmin, async (req, res): Promise<void> => {
  const params = CreatePackageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreatePackageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [pkg] = await db.insert(packagesTable).values({
    gameId: params.data.gameId,
    name: parsed.data.name,
    amount: parsed.data.amount,
    price: String(parsed.data.price),
    currency: parsed.data.currency,
    originalPrice: parsed.data.originalPrice != null ? String(parsed.data.originalPrice) : null,
    description: parsed.data.description ?? null,
    ...(req.body.priceUsd != null ? { priceUsd: String(req.body.priceUsd) } : {}),
    ...(req.body.priceSyp != null ? { priceSyp: String(req.body.priceSyp) } : {}),
  } as any).returning();

  res.status(201).json({
    id: pkg.id,
    gameId: pkg.gameId,
    name: pkg.name,
    amount: pkg.amount,
    price: pkg.price,
    currency: pkg.currency,
    priceUsd: (pkg as any).priceUsd ?? null,
    priceSyp: (pkg as any).priceSyp ?? null,
    originalPrice: pkg.originalPrice,
    description: pkg.description,
    isActive: pkg.isActive,
    createdAt: pkg.createdAt.toISOString(),
  });
});

// PATCH /packages/:packageId (admin)
router.patch("/packages/:packageId", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdatePackageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdatePackageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.name != null) updateData.name = parsed.data.name;
  if (parsed.data.amount != null) updateData.amount = parsed.data.amount;
  if (parsed.data.price != null) updateData.price = String(parsed.data.price);
  if (parsed.data.currency != null) updateData.currency = parsed.data.currency;
  if (parsed.data.originalPrice != null) updateData.originalPrice = String(parsed.data.originalPrice);
  if (parsed.data.description != null) updateData.description = parsed.data.description;
  if (parsed.data.isActive != null) updateData.isActive = parsed.data.isActive;
  if (req.body.priceUsd != null) updateData.priceUsd = String(req.body.priceUsd);
  if (req.body.priceSyp != null) updateData.priceSyp = String(req.body.priceSyp);

  const [pkg] = await db
    .update(packagesTable)
    .set(updateData)
    .where(eq(packagesTable.id, params.data.packageId))
    .returning();

  if (!pkg) {
    res.status(404).json({ error: "الباقة غير موجودة" });
    return;
  }

  res.json({
    id: pkg.id,
    gameId: pkg.gameId,
    name: pkg.name,
    amount: pkg.amount,
    price: pkg.price,
    currency: pkg.currency,
    priceUsd: (pkg as any).priceUsd ?? null,
    priceSyp: (pkg as any).priceSyp ?? null,
    originalPrice: pkg.originalPrice,
    description: pkg.description,
    isActive: pkg.isActive,
    createdAt: pkg.createdAt.toISOString(),
  });
});

// DELETE /packages/:packageId (admin)
router.delete("/packages/:packageId", requireAdmin, async (req, res): Promise<void> => {
  const params = DeletePackageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(packagesTable).where(eq(packagesTable.id, params.data.packageId));
  res.json({ message: "تم حذف الباقة بنجاح" });
});

export default router;

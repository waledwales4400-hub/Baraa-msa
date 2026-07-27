/**
 * Static file serving for uploaded receipts.
 * GET /api/uploads/:filename
 *
 * Files are served from the local `uploads/` directory.
 * To migrate to cloud storage: remove this route and update `fileToUrl`
 * in lib/upload.ts to return cloud URLs instead.
 */
import { Router, type IRouter } from "express";
import path from "path";
import { UPLOAD_DIR } from "../lib/upload";
import { requireAuth } from "../middlewares/auth";
import { db, depositsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

// Serve uploaded files — requires auth so receipts aren't publicly accessible
router.get("/uploads/:filename", requireAuth, async (req, res): Promise<void> => {
  const filename = path.basename(String(req.params.filename ?? "")); // prevent path traversal
  if (!filename) {
    res.status(400).json({ error: "اسم الملف غير صالح" });
    return;
  }
  const fileUrl = `/api/uploads/${filename}`;
  const [deposit] = await db
    .select({ userId: depositsTable.userId })
    .from(depositsTable)
    .where(eq(depositsTable.proofImageUrl, fileUrl))
    .limit(1);
  if (!deposit) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }
  const [viewer] = await db
    .select({ role: usersTable.role })
    .from(usersTable)
    .where(eq(usersTable.id, req.session.userId!))
    .limit(1);
  if (deposit.userId !== req.session.userId && viewer?.role !== "admin") {
    res.status(403).json({ error: "غير مصرح لك بالوصول" });
    return;
  }
  res.sendFile(path.join(UPLOAD_DIR, filename), (err) => {
    if (err) res.status(404).json({ error: "الملف غير موجود" });
  });
});

export default router;

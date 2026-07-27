import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import authRoutes from "./src/server/routes/authRoutes";
import walletRoutes from "./src/server/routes/walletRoutes";
import catalogRoutes from "./src/server/routes/catalogRoutes";
import orderRoutes from "./src/server/routes/orderRoutes";
import adminRoutes from "./src/server/routes/adminRoutes";
import notificationRoutes from "./src/server/routes/notificationRoutes";
import { requestLogger } from "./src/server/middleware/loggerMiddleware";
import { securityHeaders, corsConfig } from "./src/server/middleware/securityMiddleware";
import { globalApiLimiter, authLimiter, financialLimiter } from "./src/server/middleware/rateLimiterMiddleware";
import { errorHandler } from "./src/server/middleware/errorHandlerMiddleware";

const app = express();
const PORT = 3000;

// Security and Logging Middlewares
app.use(securityHeaders);
app.use(corsConfig);
app.use(requestLogger);
app.use(express.json({ limit: "10mb" }));

// Rate Limiters
app.use("/api/", globalApiLimiter);
app.use("/api/auth", authLimiter);
app.use("/api/wallet", financialLimiter);

// API Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    environment: process.env.NODE_ENV || "development",
    service: "GameVerse Digital TopUp Platform",
    timestamp: new Date().toISOString()
  });
});

// Info route
app.get("/api/info", (req, res) => {
  res.json({
    backendCapabilities: [
      "نظام مصادقة المستخدمين وتوليد رموز JWT وآمن بقواعد تشفير bcrypt",
      "محفظة مالية بالدولار برصيد ذري وسجل عمليات دقيق (Transaction Ledger)",
      "نظام إيداعات شام كاش وسيريتل كاش مع مراجعة وموافقة آمنة من الإدارة",
      "كتالوج ألعاب ومنتجات بمدخلات ديناميكية (Player ID, Zone ID)",
      "نظام تنفيذ طلبات الشراء للألعاب والكروت الرقمية مع تسليم فوري للأكواد",
      "لوحة تحكم إدارية ومؤشرات أداء شاملة"
    ],
    usageAndLimits: {
      isFree: "نعم، النظام يعمل بالكامل في بيئة متكاملة جاهزة للإنتاج",
      limitsType: "غير محدد",
      howToCheck: "يمكنك اختبار جميع الروابط ومسارات الـ API مباشرة"
    }
  });
});

app.post("/api/ask", (req, res) => {
  const { prompt } = req.body;
  res.json({
    reply: `تم استلام الطلب من العميل: "${prompt}". خادم GameVerse يعمل بكفاءة وبشكل آمن وجاهز لكل العمليات.`
  });
});

// Register Core Backend API Routes
app.use("/api/auth", authRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/catalog", catalogRoutes);
app.use("/api", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);

// Download bot or full project endpoint
app.get(["/api/download-project", "/download", "/telegram_gaming_store_bot.zip", "/project_source.zip"], (req, res) => {
  const zipPath = path.join(process.cwd(), "telegram_gaming_store_bot.zip");
  res.download(zipPath, "telegram_gaming_store_bot.zip", (err) => {
    if (err && !res.headersSent) {
      res.status(404).json({ error: "ملف الأرشيف غير موجود" });
    }
  });
});

// Centralized Error Handling Middleware
app.use(errorHandler);

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[GameVerse Server] Listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

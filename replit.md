# منصة شحن الألعاب

منصة متكاملة لشحن الألعاب الإلكترونية تدعم PUBG Mobile وFree Fire وMobile Legends وeFootball مع نظام محفظة ولوحة أدمن كاملة.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — تشغيل الـ API server (port 8080)
- `pnpm --filter @workspace/game-charging run dev` — تشغيل الفرونت إند
- `pnpm run typecheck` — فحص الكود TypeScript
- `pnpm --filter @workspace/api-spec run codegen` — إعادة توليد الـ hooks من OpenAPI spec
- `pnpm --filter @workspace/db run push` — دفع تغييرات قاعدة البيانات

## Admin Access

- Email: `admin@gamecharge.com`
- Password: `admin123`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Wouter + TanStack Query + Framer Motion
- API: Express 5 + express-session (cookie-based auth) + bcrypt
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (zod/v4), drizzle-zod
- API codegen: Orval (from OpenAPI spec)

## Database Tables

- `users` — حسابات المستخدمين (role: user/admin)
- `wallets` — محافظ المستخدمين والرصيد
- `transactions` — سجل حركات الرصيد (credit/debit)
- `games` — الألعاب المدعومة
- `packages` — باقات الشحن لكل لعبة
- `orders` — طلبات الشحن
- `deposits` — طلبات الإيداع
- `notifications` — إشعارات المستخدمين

## Pages

- `/` — الصفحة الرئيسية مع عرض الألعاب
- `/login`, `/register` — تسجيل الدخول والتسجيل
- `/games/:gameId` — شحن لعبة محددة مع اختيار الباقة
- `/wallet` — المحفظة والمعاملات
- `/deposit` — طلب إيداع
- `/orders`, `/orders/:id` — سجل الطلبات
- `/notifications` — الإشعارات
- `/profile` — الملف الشخصي
- `/admin` — لوحة الإحصائيات
- `/admin/users` — إدارة المستخدمين
- `/admin/games` — إدارة الألعاب
- `/admin/packages/:gameId` — إدارة الباقات
- `/admin/orders` — إدارة الطلبات
- `/admin/deposits` — مراجعة طلبات الإيداع

## Architecture Decisions

- Cookie-based sessions (express-session) مع SESSION_SECRET — أبسط من JWT لهذا النوع من التطبيقات
- Balance deduction عند إنشاء الطلب مباشرة (not on completion) — الأدمن يغير الحالة لاحقاً
- Deposit approval يضيف الرصيد تلقائياً عبر transactions table
- Refund يسترد الرصيد تلقائياً عند تغيير status لـ refunded

## User Preferences

- المنصة بالعربية (RTL) مع خط Tajawal
- لا استخدام للبيانات الوهمية — كل شيء حقيقي في قاعدة البيانات

## Gotchas

- `SESSION_SECRET` يجب أن يكون موجوداً في البيئة
- bcrypt بحاجة لـ `onlyBuiltDependencies` في pnpm-workspace.yaml
- CORS مضبوط على `credentials: true` للـ session cookies
- Admin routes محمية بـ `requireAdmin` middleware

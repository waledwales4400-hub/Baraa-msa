import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import walletRouter from "./wallet";
import gamesRouter from "./games";
import ordersRouter from "./orders";
import depositsRouter from "./deposits";
import notificationsRouter from "./notifications";
import adminRouter from "./admin";
import settingsRouter from "./settings";
import uploadsRouter from "./uploads";
import productsRouter from "./products";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(walletRouter);
router.use(gamesRouter);
router.use(productsRouter);
router.use(ordersRouter);
router.use(depositsRouter);
router.use(notificationsRouter);
router.use(adminRouter);
router.use(settingsRouter);
router.use(uploadsRouter);

export default router;

import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import mindmapRouter from "./mindmap";
import conceptsRouter from "./concepts";
import progressRouter from "./progress";
import leaderboardRouter from "./leaderboard";
import profileRouter from "./profile";
import adminAuthRouter from "./admin/auth";
import adminRouter from "./admin/index";

const router: IRouter = Router();

router.use(healthRouter);
router.use(productsRouter);
router.use(mindmapRouter);
router.use(conceptsRouter);
router.use(progressRouter);
router.use(leaderboardRouter);
router.use(profileRouter);
router.use(adminAuthRouter);
router.use(adminRouter);

export default router;

import { Router } from "express";
import { adminAuthMiddleware } from "../../middlewares/adminAuth";
import productsRouter from "./products";
import branchesRouter from "./branches";
import conceptsRouter from "./concepts";
import conceptLevelsRouter from "./conceptLevels";
import mcqsRouter from "./mcqs";
import badgesRouter from "./badges";
import resourcesRouter from "./resources";
import usersRouter from "./users";
import generateRouter from "./generate";
import reviewQueueRouter from "./reviewQueue";

const router = Router();
router.use(adminAuthMiddleware);
router.use(productsRouter);
router.use(branchesRouter);
router.use(conceptsRouter);
router.use(conceptLevelsRouter);
router.use(mcqsRouter);
router.use(badgesRouter);
router.use(resourcesRouter);
router.use(usersRouter);
router.use(generateRouter);
router.use(reviewQueueRouter);

export default router;

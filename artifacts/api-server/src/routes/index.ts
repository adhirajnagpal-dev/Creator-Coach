import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import userRouter from "./user";
import followerLogsRouter from "./follower-logs";
import experimentsRouter from "./experiments";
import analyticsRouter from "./analytics";
import roadmapRouter from "./roadmap";
import coachRouter from "./coach";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(userRouter);
router.use(followerLogsRouter);
router.use(experimentsRouter);
router.use(analyticsRouter);
router.use(roadmapRouter);
router.use(coachRouter);
router.use(dashboardRouter);

export default router;

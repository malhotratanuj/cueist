import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware, getAuth, clerkClient } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { logger } from "./lib/logger";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

app.use(cors({ credentials: true, origin: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
);

// Auto-register authenticated users into the users table on first API call
app.use("/api", async (req: Request, _res: Response, next: NextFunction) => {
  const { userId } = getAuth(req);
  if (!userId) return next();
  try {
    // Fetch user details from Clerk to get email/username
    const clerkUser = await clerkClient.users.getUser(userId);
    const email = clerkUser.emailAddresses[0]?.emailAddress ?? "";
    const username =
      clerkUser.username ??
      clerkUser.firstName ??
      clerkUser.emailAddresses[0]?.emailAddress?.split("@")[0] ??
      userId.slice(0, 12);
    await db
      .insert(usersTable)
      .values({ id: userId, username, email, totalPoints: 0 })
      .onConflictDoNothing();
  } catch {
    // Non-fatal — don't block the request if registration fails
  }
  next();
});

app.use("/api", router);

export default app;

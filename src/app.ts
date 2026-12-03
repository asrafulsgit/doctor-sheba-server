import express, { Application, raw, Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import globalErrorHandler from "./app/middlewares/globalErrorHandler";
import notFound from "./app/middlewares/notFound";
import router from "./app/routes";
import { envVars } from "./app/config";
import "./app/utils/cronJob";
import "./app/workers/googleMeet.workers";
import "./app/workers/refund.workers";
// import "./app/modules/payment/invoice/test";
// import "./app/modules/prescription/test";
import { stripeWebhook } from "./app/modules/payment/payment.services";
import rateLimitConfig from "./app/config/rateLimit";
import { createRateLimitMiddleware } from "./app/middlewares/rateLimiter";
import { googleRouter } from "./app/modules/appointment/googleCalendar/googleCalender.routes";

const app: Application = express();

app.post(
  ["/webhook", "/webhooks"],
  raw({ type: "application/json" }),
  (req: Request, res: Response) => {
    return stripeWebhook(req, res);
  },
);
app.set("trust proxy", 1);
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  }),
);

//parser
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(createRateLimitMiddleware(rateLimitConfig.global))
app.use(googleRouter);
app.use("/api/v1", router);

app.get("/", (req: Request, res: Response) => {
  res.send({
    Message: "Server is running..",
    environment: envVars.NODE_ENV,
    uptime: process.uptime().toFixed() + " sec",
  });
});

app.use(globalErrorHandler);

app.use(notFound);


export default app;

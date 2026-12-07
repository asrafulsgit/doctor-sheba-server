import { Server } from "http";
import app from "./app";
import { envVars } from "./app/config";
import { redisConnection, redisDisconnect } from "./app/config/redis";
import { closeQueues } from "./app/utils/queues";

const SHUTDOWN_TIMEOUT_MS = 25_000;

let server: Server | undefined;
let isShuttingDown = false;

async function shutdown(reason: string, exitCode = 0): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`${reason} received. Shutting down gracefully...`);

  // force exit if cleanup hangs
  setTimeout(() => {
    console.error("Graceful shutdown timed out. Forcing exit.");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS).unref();

  try {
    // Stop accepting new connections, let in-flight requests finish
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close((err) => (err ? reject(err) : resolve()));
        server!.closeIdleConnections();
      });
    }

    // close resources
    await closeQueues();
    await redisDisconnect();

    console.log("Shutdown complete.");
    process.exit(exitCode);
  } catch (error) {
    console.error("Error during shutdown:", error);
    process.exit(1);
  }
}

// startup failures
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
  void shutdown("unhandledRejection", 1);
});
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  void shutdown("uncaughtException", 1);
});

async function bootstrap(): Promise<void> {
  try {
    await redisConnection();

    server = app.listen(envVars.PORT, () => {
      console.log(`🚀 Server is running at http://localhost:${envVars.PORT}`);
    });

    // Must exceed your load balancer's idle timeout
    server.keepAliveTimeout = 65_000;
    server.headersTimeout = 66_000;

    server.on("error", (error) => {
      console.error("Server error:", error);
      void shutdown("serverError", 1);
    });
  } catch (error) {
    console.error("Error during server startup:", error);
    process.exit(1);
  }
}

void bootstrap();

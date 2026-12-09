import { Queue } from "bullmq";
import { bullmqConnectionOptions } from "../config/redis";
import { refundWorker } from "../workers/refund.workers";
import { meetingWorker } from "../workers/googleMeet.workers";

export const meetingQueue = new Queue("appointment-meetings", {
  connection: bullmqConnectionOptions,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
  },
});
export interface RefundJobData {
  refundId: string;
}

export const refundQueue = new Queue<RefundJobData>("appointment-refunds", {
  connection: bullmqConnectionOptions,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
  },
});

export async function closeQueues(): Promise<void> {
  const workers = await Promise.allSettled([
    refundWorker.close(),
    meetingWorker.close(),
  ]);

  const queues = await Promise.allSettled([
    refundQueue.close(),
    meetingQueue.close(),
  ]);

  [...workers, ...queues].forEach((r) => {
    if (r.status === "rejected")
      console.error("Queue cleanup error:", r.reason);
  });
}

import { Queue } from "bullmq";
import { redisConnection } from "../lib/redis";

// Main queue — Stage 3 (enqueue) pushes jobs here, the worker (separate file) consumes them
export const fileQueue = new Queue("file-processing", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: { age: 3600 }, // keep completed jobs 1hr for debugging, then prune
    removeOnFail: false, // keep failed jobs around until they're moved to dead-letter or retried
  },
});

// Separate queue acting as the dead-letter store.
// The worker pushes here itself once a job exhausts its `attempts`.
export const deadLetterQueue = new Queue("file-processing-dlq", {
  connection: redisConnection,
});

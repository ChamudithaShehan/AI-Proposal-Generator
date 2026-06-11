const IS_DEV = process.env.NODE_ENV !== "production";

export const logger = {
  info(message: string, meta?: Record<string, any>) {
    console.log(`[INFO] [${new Date().toISOString()}] ${message}`, meta ? JSON.stringify(meta) : "");
  },
  warn(message: string, meta?: Record<string, any>) {
    console.warn(`[WARN] [${new Date().toISOString()}] ${message}`, meta ? JSON.stringify(meta) : "");
  },
  error(message: string, error?: unknown, meta?: Record<string, any>) {
    const errorDetails = error instanceof Error ? { message: error.message, stack: error.stack } : error;
    console.error(
      `[ERROR] [${new Date().toISOString()}] ${message}`,
      JSON.stringify({ error: errorDetails, ...meta })
    );
  },
  debug(message: string, meta?: Record<string, any>) {
    if (IS_DEV) {
      console.log(`[DEBUG] [${new Date().toISOString()}] ${message}`, meta ? JSON.stringify(meta) : "");
    }
  },
};

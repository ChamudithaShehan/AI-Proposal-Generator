import { NextResponse } from "next/server";
import { AppError } from "./errors";
import { logger } from "./logger";

type ApiRouteHandler = (request: any, context?: any) => Promise<Response>;

export function wrapApiRoute(handler: ApiRouteHandler): ApiRouteHandler {
  return async (request: any, context?: any) => {
    try {
      return await handler(request, context);
    } catch (err) {
      logger.error("API Route Error", err);
      if (err instanceof AppError) {
        return NextResponse.json(
          { error: err.message, code: err.code },
          { status: err.statusCode }
        );
      }
      const message = err instanceof Error ? err.message : "Internal Server Error";
      return NextResponse.json(
        { error: message, code: "INTERNAL_ERROR" },
        { status: 500 }
      );
    }
  };
}

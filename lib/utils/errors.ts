export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, "VALIDATION_ERROR");
  }
}

export class StorageError extends AppError {
  constructor(message: string) {
    super(message, 500, "STORAGE_ERROR");
  }
}

export class AIServiceError extends AppError {
  constructor(message: string) {
    super(message, 502, "AI_SERVICE_ERROR");
  }
}

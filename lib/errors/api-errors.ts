export class ApiError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly details?: Record<string, unknown>;

  constructor(message: string, code: string, status: number, details?: Record<string, unknown>) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export class ValidationError extends ApiError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "VALIDATION_ERROR", 400, details);
    this.name = "ValidationError";
  }
}

export class AuthenticationError extends ApiError {
  constructor(message: string = "Authentication required") {
    super(message, "AUTHENTICATION_ERROR", 401);
    this.name = "AuthenticationError";
  }
}

export class AuthorizationError extends ApiError {
  constructor(message: string = "Insufficient permissions") {
    super(message, "AUTHORIZATION_ERROR", 403);
    this.name = "AuthorizationError";
  }
}

export class NotFoundError extends ApiError {
  constructor(resource: string = "Resource") {
    super(`${resource} not found`, "NOT_FOUND", 404);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends ApiError {
  constructor(message: string) {
    super(message, "CONFLICT", 409);
    this.name = "ConflictError";
  }
}

export class RateLimitError extends ApiError {
  constructor(message: string = "Too many requests") {
    super(message, "RATE_LIMIT_EXCEEDED", 429);
    this.name = "RateLimitError";
  }
}

export class InternalError extends ApiError {
  constructor(message: string = "Internal server error") {
    super(message, "INTERNAL_ERROR", 500);
    this.name = "InternalError";
  }
}

export function handleApiError(error: unknown): { response: Response; error: ApiError } {
  if (error instanceof ApiError) {
    return {
      response: Response.json(
        {
          error: error.message,
          code: error.code,
          details: error.details,
        },
        { status: error.status }
      ),
      error,
    };
  }

  if (error instanceof Error) {
    console.error("Unhandled error:", error);
    return {
      response: Response.json(
        {
          error: "Internal server error",
          code: "INTERNAL_ERROR",
        },
        { status: 500 }
      ),
      error: new InternalError(error.message),
    };
  }

  return {
    response: Response.json(
      {
        error: "Unknown error",
        code: "UNKNOWN_ERROR",
      },
      { status: 500 }
    ),
    error: new InternalError("Unknown error"),
  };
}

export function createErrorResponse(error: ApiError): Response {
  return Response.json(
    {
      error: error.message,
      code: error.code,
      details: error.details,
    },
    { status: error.status }
  );
}

export function createSuccessResponse<T>(data: T, status: number = 200): Response {
  return Response.json(data, { status });
}

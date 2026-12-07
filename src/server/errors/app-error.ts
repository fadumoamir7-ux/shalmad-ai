export type ErrorCategory =
  | "validation"
  | "auth"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "rate_limit"
  | "dependency"
  | "unavailable"
  | "internal";

const DEFAULT_MESSAGES: Record<ErrorCategory, string> = {
  validation: "Please check your input and try again.",
  auth: "Please sign in to continue.",
  forbidden: "You do not have permission to do that.",
  not_found: "We could not find what you were looking for.",
  conflict: "That action conflicts with the current state.",
  rate_limit: "Too many requests. Please wait and try again.",
  dependency: "A required service is temporarily unavailable. Please try again later.",
  unavailable: "This feature is not available right now.",
  internal: "We couldn't complete your request. Your work has been preserved where possible.",
};

export class AppError extends Error {
  readonly category: ErrorCategory;
  readonly status: number;
  readonly publicMessage: string;
  readonly code?: string;
  readonly details?: Record<string, unknown>;

  constructor(options: {
    category: ErrorCategory;
    status?: number;
    publicMessage?: string;
    code?: string;
    details?: Record<string, unknown>;
    cause?: unknown;
  }) {
    super(options.publicMessage ?? DEFAULT_MESSAGES[options.category]);
    this.name = "AppError";
    this.category = options.category;
    this.status =
      options.status ??
      ({
        validation: 400,
        auth: 401,
        forbidden: 403,
        not_found: 404,
        conflict: 409,
        rate_limit: 429,
        dependency: 502,
        unavailable: 503,
        internal: 500,
      }[options.category] as number);
    this.publicMessage = options.publicMessage ?? DEFAULT_MESSAGES[options.category];
    this.code = options.code;
    this.details = options.details;
    if (options.cause !== undefined) {
      (this as Error & { cause?: unknown }).cause = options.cause;
    }
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

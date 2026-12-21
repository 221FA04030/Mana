/** An expected failure with a status and a message that is safe to show to people. */
export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static invalid(message, details) {
    return new AppError(400, 'invalid', message, details);
  }

  static signedOut(message = 'Please sign in to continue.') {
    return new AppError(401, 'signed_out', message);
  }

  static forbidden(message = 'You are not allowed to do that.') {
    return new AppError(403, 'forbidden', message);
  }

  static notFound(message = 'Not found') {
    return new AppError(404, 'not_found', message);
  }

  static conflict(message, details) {
    return new AppError(409, 'conflict', message, details);
  }

  static unavailable(message) {
    return new AppError(503, 'unavailable', message);
  }
}

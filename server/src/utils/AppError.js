/** An expected failure with a status and a message that is safe to show to people. */
export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static notFound(message = 'Not found') {
    return new AppError(404, 'not_found', message);
  }
}

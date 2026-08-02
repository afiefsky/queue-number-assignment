export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const notFound = (msg = "not found") => new AppError(404, msg);
export const conflict = (msg = "conflict") => new AppError(409, msg);
export const badRequest = (msg = "bad request") => new AppError(400, msg);

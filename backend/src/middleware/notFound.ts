import type { RequestHandler } from "express";
import { AppError } from "../utils/errors";

export const notFound: RequestHandler = (request, _response, next) => {
  next(
    new AppError(
      "NOT_FOUND",
      404,
      `No route matches ${request.method} ${request.path}.`,
    ),
  );
};

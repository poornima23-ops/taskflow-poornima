import { ApiError } from "./errors.js";

export function validationError(fields) {
  throw new ApiError(400, "validation failed", fields);
}


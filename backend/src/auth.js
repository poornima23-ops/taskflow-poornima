import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "./config.js";
import { ApiError } from "./errors.js";

export async function hashPassword(password) {
  return bcrypt.hash(password, config.bcryptRounds);
}

export async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function signToken(user) {
  return jwt.sign(
    {
      user_id: user.id,
      email: user.email
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

export function authenticate(req, _res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next(new ApiError(401, "unauthorized"));
  }

  try {
    req.auth = jwt.verify(header.slice(7), config.jwtSecret);
    return next();
  } catch {
    return next(new ApiError(401, "unauthorized"));
  }
}


import { Router } from "express";
import { randomUUID } from "node:crypto";
import { ApiError } from "../errors.js";
import { comparePassword, hashPassword, signToken } from "../auth.js";
import { createUser, findUserByEmail } from "../repositories/users.js";
import { validate, loginSchema, registerSchema } from "../validation.js";

export const authRouter = Router();

authRouter.post("/register", async (req, res, next) => {
  try {
    const payload = validate(registerSchema, req.body);
    const existing = await findUserByEmail(payload.email.toLowerCase());
    if (existing) {
      throw new ApiError(400, "validation failed", { email: "is already taken" });
    }

    const user = await createUser({
      id: randomUUID(),
      name: payload.name,
      email: payload.email.toLowerCase(),
      password: await hashPassword(payload.password)
    });

    return res.status(201).json({
      token: signToken(user),
      user
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const payload = validate(loginSchema, req.body);
    const user = await findUserByEmail(payload.email.toLowerCase());
    if (!user) {
      throw new ApiError(401, "unauthorized");
    }

    const isValid = await comparePassword(payload.password, user.password);
    if (!isValid) {
      throw new ApiError(401, "unauthorized");
    }

    return res.json({
      token: signToken(user),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        created_at: user.created_at
      }
    });
  } catch (error) {
    return next(error);
  }
});


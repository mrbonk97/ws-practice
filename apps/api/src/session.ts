import { randomBytes } from "node:crypto";
import session from "express-session";

declare module "express-session" {
  interface SessionData {
    roomId?: string;
  }
}

export const appSession = session({
  secret: randomBytes(32).toString("hex"),
  name: "sid",
  saveUninitialized: false,
  resave: false,
});

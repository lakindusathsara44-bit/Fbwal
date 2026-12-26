import "dotenv/config";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { Pool } from "pg";
import { createHmac } from "node:crypto";

const required = ["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL"];
for (const key of required) {
  if (!process.env[key]) throw new Error(key + " is required");
}
if (process.env.BETTER_AUTH_SECRET.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must be at least 32 characters");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const normalizeEmail = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
const emailLockKey = (value) => createHmac("sha256", process.env.BETTER_AUTH_SECRET).update(normalizeEmail(value)).digest("hex");

const beforeAuth = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/sign-in/email") return;
  const email = normalizeEmail(ctx.body?.email);
  if (!email) return;
  const lockKey = emailLockKey(email);

  await pool.query(
    "UPDATE login_attempts SET failed_attempts = 0, locked_until = NULL, updated_at = now() WHERE acd = $1 AND locked_until <= now()",
    [lockKey]
  );
  const result = await pool.query(
    "SELECT locked_until FROM login_attempts WHERE acd = $1 LIMIT 1",
    [lockKey]
  );
  if (result.rows[0]?.locked_until && new Date(result.rows[0].locked_until).getTime() > Date.now()) {
    throw new APIError("TOO_MANY_REQUESTS", {
      message: "Too many unsuccessful sign-in attempts. Please try again in 15 minutes."
    });
  }
});

const afterAuth = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/sign-in/email") return;
  const email = normalizeEmail(ctx.body?.email);
  if (!email) return;
  const lockKey = emailLockKey(email);

  if (ctx.context.newSession) {
    await pool.query("DELETE FROM login_attempts WHERE acd = $1", [lockKey]);
    return;
  }

  const returned = ctx.context.returned;
  const status = returned?.status ?? returned?.statusCode;
  const code = String(returned?.body?.code ?? returned?.code ?? returned?.error?.code ?? "");
  if (status !== 401 && code !== "INVALID_EMAIL_OR_PASSWORD") return;

  await pool.query(
    "INSERT INTO login_attempts (acd, failed_attempts, locked_until, updated_at) " +
    "VALUES ($1, 1, NULL, now()) " +
    "ON CONFLICT (acd) DO UPDATE SET " +
    "failed_attempts = login_attempts.failed_attempts + 1, " +
    "locked_until = CASE WHEN login_attempts.failed_attempts + 1 >= $2 " +
    "THEN now() + ($3 * interval '1 minute') ELSE login_attempts.locked_until END, " +
    "updated_at = now()",
    [lockKey, MAX_FAILED_ATTEMPTS, LOCK_MINUTES]
  );
});

const facebookClientId = process.env.FACEBOOK_CLIENT_ID;
const facebookClientSecret = process.env.FACEBOOK_CLIENT_SECRET;
if (Boolean(facebookClientId) !== Boolean(facebookClientSecret)) {
  throw new Error("FACEBOOK_CLIENT_ID and FACEBOOK_CLIENT_SECRET must be configured together");
}
const facebookConfigured = Boolean(facebookClientId && facebookClientSecret);
const frontendOrigin = process.env.FRONTEND_URL || "https://lakindusathsara44-bit.github.io";

export const auth = betterAuth({
  appName: "Fbwal",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: pool,
  trustedOrigins: [process.env.BETTER_AUTH_URL, frontendOrigin],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    autoSignIn: true
  },
  socialProviders: facebookConfigured ? {
    facebook: {
      clientId: facebookClientId,
      clientSecret: facebookClientSecret,
      scopes: ["email", "public_profile"]
    }
  } : {},
  user: {
    fields: { email: "acd" }
  },
  account: {
    fields: { password: "adc" },
    encryptOAuthTokens: true
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 3600, max: 5 }
    }
  },
  hooks: { before: beforeAuth, after: afterAuth },
  session: {
    expiresIn: 60 * 60 * 24 * 3,
    updateAge: 0,
    disableSessionRefresh: true,
    cookieCache: { enabled: false }
  },
  advanced: {
    ipAddress: {
      // server/index.js overwrites this header using Express's trusted-proxy-aware req.ip.
      ipAddressHeaders: ["x-fbwal-client-ip"]
    },
    useSecureCookies: process.env.NODE_ENV === "production",
    defaultCookieAttributes: {
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production"
    }
  }
});

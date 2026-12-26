import "dotenv/config";
import { betterAuth } from "better-auth";
import { Pool } from "pg";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
if (!process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must be at least 32 characters");
}
if (!process.env.BETTER_AUTH_URL) throw new Error("BETTER_AUTH_URL is required");
if (!process.env.FACEBOOK_CLIENT_ID || !process.env.FACEBOOK_CLIENT_SECRET) {
  throw new Error("Facebook OAuth credentials are required");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000
});

export const auth = betterAuth({
  appName: "Fbwal",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: pool,
  trustedOrigins: [process.env.BETTER_AUTH_URL],
  socialProviders: {
    facebook: {
      clientId: process.env.FACEBOOK_CLIENT_ID,
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
      scopes: ["email", "public_profile"]
    }
  },
  account: {
    encryptOAuthTokens: true
  },
  session: {
    expiresIn: 60 * 60 * 6,
    updateAge: 0,
    disableSessionRefresh: true,
    cookieCache: { enabled: false }
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production"
  }
});
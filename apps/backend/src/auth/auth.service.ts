import { Injectable, UnauthorizedException, ServiceUnavailableException } from "@nestjs/common";
import {
  createHash,
  createPublicKey,
  randomBytes,
  timingSafeEqual,
  verify as verifySignature,
} from "crypto";
import { PrismaService } from "../prisma/prisma.service";

const GOOGLE_ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);
const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_KEYS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const SESSION_COOKIE = "dino_session";
const OAUTH_COOKIE = "dino_google_oauth";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

type GoogleJwk = { kid: string; kty: string; n: string; e: string; alg?: string; use?: string };
type GoogleClaims = {
  iss: string;
  aud: string | string[];
  exp: number;
  iat: number;
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  nonce: string;
  azp?: string;
};

@Injectable()
export class AuthService {
  private keyCache: { keys: GoogleJwk[]; expiresAt: number } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  private get clientId(): string {
    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new ServiceUnavailableException("Google sign-in is not configured.");
    }
    return process.env.GOOGLE_CLIENT_ID;
  }

  get frontendOrigin(): string {
    return process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";
  }

  get sessionCookieName(): string {
    return SESSION_COOKIE;
  }

  get oauthCookieName(): string {
    return OAUTH_COOKIE;
  }

  createGoogleAuthorizationUrl() {
    const state = randomBytes(32).toString("base64url");
    const nonce = randomBytes(32).toString("base64url");
    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const redirectUri = this.callbackUrl;
    const url = new URL(GOOGLE_AUTH_URL);
    url.search = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      nonce,
      code_challenge: challenge,
      code_challenge_method: "S256",
    }).toString();
    return { url: url.toString(), state, nonce, verifier };
  }

  async finishGoogleSignIn(
    code: string,
    oauth: { state: string; nonce: string; verifier: string },
    state: string,
  ) {
    if (!this.safeEqual(oauth.state, state))
      throw new UnauthorizedException("Invalid sign-in state.");
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientSecret) throw new ServiceUnavailableException("Google sign-in is not configured.");

    const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: this.clientId,
        client_secret: clientSecret,
        redirect_uri: this.callbackUrl,
        grant_type: "authorization_code",
        code_verifier: oauth.verifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!tokenResponse.ok)
      throw new UnauthorizedException("Google sign-in could not be completed.");
    const tokenResult = (await tokenResponse.json()) as { id_token?: string };
    if (!tokenResult.id_token)
      throw new UnauthorizedException("Google did not return an identity token.");

    const claims = await this.verifyGoogleIdToken(tokenResult.id_token);
    if (!this.safeEqual(claims.nonce, oauth.nonce))
      throw new UnauthorizedException("Invalid sign-in nonce.");
    if (!claims.email || claims.email_verified !== true) {
      throw new UnauthorizedException("A verified Google email is required.");
    }

    const identity = await this.prisma.authIdentity.findUnique({
      where: { provider_providerSubject: { provider: "google", providerSubject: claims.sub } },
      include: { user: true },
    });
    const user = identity
      ? identity.user
      : await this.prisma.$transaction(async (tx) => {
          const created = await tx.user.create({
            data: {
              email: claims.email,
              name: claims.name ?? null,
              identities: { create: { provider: "google", providerSubject: claims.sub } },
            },
          });
          // The first account adopts workspaces created before sign-in was added.
          if ((await tx.user.count()) === 1) {
            await tx.workspace.updateMany({
              where: { ownerId: null },
              data: { ownerId: created.id },
            });
          }
          return created;
        });

    const sessionToken = randomBytes(32).toString("base64url");
    await this.prisma.authSession.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(sessionToken),
        expiresAt: new Date(Date.now() + SESSION_TTL_SECONDS * 1000),
      },
    });
    return { sessionToken, user: this.toPublicUser(user), maxAge: SESSION_TTL_SECONDS };
  }

  async getUserFromCookie(cookieHeader?: string) {
    const token = this.readCookie(cookieHeader, SESSION_COOKIE);
    if (!token) return null;
    const session = await this.prisma.authSession.findUnique({
      where: { tokenHash: this.hashToken(token) },
      include: { user: true },
    });
    if (!session || session.expiresAt <= new Date()) return null;
    return this.toPublicUser(session.user);
  }

  async logout(cookieHeader?: string): Promise<void> {
    const token = this.readCookie(cookieHeader, SESSION_COOKIE);
    if (token)
      await this.prisma.authSession.deleteMany({ where: { tokenHash: this.hashToken(token) } });
  }

  oauthCookieValue(value: { state: string; nonce: string; verifier: string }): string {
    return Buffer.from(JSON.stringify(value)).toString("base64url");
  }

  readOauthCookie(cookieHeader?: string) {
    const value = this.readCookie(cookieHeader, OAUTH_COOKIE);
    if (!value) return null;
    try {
      const parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as {
        state: string;
        nonce: string;
        verifier: string;
      };
      if (![parsed.state, parsed.nonce, parsed.verifier].every((item) => typeof item === "string"))
        return null;
      return parsed;
    } catch {
      return null;
    }
  }

  private get callbackUrl() {
    return process.env.GOOGLE_CALLBACK_URL ?? "http://localhost:4000/auth/google/callback";
  }

  private async verifyGoogleIdToken(token: string): Promise<GoogleClaims> {
    const parts = token.split(".");
    if (parts.length !== 3) throw new UnauthorizedException("Invalid Google identity token.");
    let header: { alg?: string; kid?: string };
    let claims: GoogleClaims;
    try {
      header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
      claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    } catch {
      throw new UnauthorizedException("Invalid Google identity token.");
    }
    if (header.alg !== "RS256" || !header.kid)
      throw new UnauthorizedException("Unsupported Google token signature.");
    let jwk = (await this.getGoogleKeys()).find(
      (key) =>
        key.kid === header.kid &&
        key.kty === "RSA" &&
        (!key.alg || key.alg === "RS256") &&
        (!key.use || key.use === "sig"),
    );
    if (!jwk) {
      this.keyCache = null;
      jwk = (await this.getGoogleKeys()).find(
        (key) =>
          key.kid === header.kid &&
          key.kty === "RSA" &&
          (!key.alg || key.alg === "RS256") &&
          (!key.use || key.use === "sig"),
      );
    }
    if (!jwk) throw new UnauthorizedException("Google signing key was not found.");
    const publicKey = createPublicKey({ key: jwk, format: "jwk" });
    const signedData = `${parts[0]}.${parts[1]}`;
    const validSignature = verifySignature(
      "RSA-SHA256",
      Buffer.from(signedData),
      publicKey,
      Buffer.from(parts[2], "base64url"),
    );
    const now = Math.floor(Date.now() / 1000);
    const audienceMatches = Array.isArray(claims.aud)
      ? claims.aud.includes(this.clientId)
      : claims.aud === this.clientId;
    if (
      !validSignature ||
      !GOOGLE_ISSUERS.has(claims.iss) ||
      !audienceMatches ||
      (Array.isArray(claims.aud) && claims.aud.length > 1 && claims.azp !== this.clientId) ||
      typeof claims.exp !== "number" ||
      typeof claims.iat !== "number" ||
      claims.exp <= now ||
      claims.iat > now + 60 ||
      typeof claims.sub !== "string" ||
      typeof claims.nonce !== "string"
    ) {
      throw new UnauthorizedException("Google identity token could not be verified.");
    }
    return claims;
  }

  private async getGoogleKeys(): Promise<GoogleJwk[]> {
    if (this.keyCache && this.keyCache.expiresAt > Date.now()) return this.keyCache.keys;
    try {
      const response = await fetch(GOOGLE_KEYS_URL, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new Error("Google key request failed");
      const result = (await response.json()) as { keys: GoogleJwk[] };
      const maxAge = Number(
        response.headers.get("cache-control")?.match(/max-age=(\d+)/)?.[1] ?? 3600,
      );
      this.keyCache = { keys: result.keys, expiresAt: Date.now() + maxAge * 1000 };
      return result.keys;
    } catch {
      throw new ServiceUnavailableException("Could not verify Google sign-in right now.");
    }
  }

  private readCookie(cookieHeader: string | undefined, name: string): string | null {
    const pair = cookieHeader
      ?.split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${name}=`));
    if (!pair) return null;
    try {
      return decodeURIComponent(pair.slice(name.length + 1));
    } catch {
      return null;
    }
  }

  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private safeEqual(first: string, second: string): boolean {
    const a = Buffer.from(first);
    const b = Buffer.from(second);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  private toPublicUser(user: { id: string; email: string; name: string | null }) {
    return { id: user.id, email: user.email, name: user.name };
  }
}

import { Controller, Get, Logger, Post, Req, Res, UnauthorizedException } from "@nestjs/common";
import { AuthService } from "./auth.service";

type HttpRequest = {
  headers: { cookie?: string };
  query: Record<string, string | string[] | undefined>;
};
type HttpResponse = {
  setHeader: (name: string, value: string | string[]) => void;
  redirect: (url: string) => unknown;
  status: (code: number) => { json: (value: unknown) => unknown };
};

const production = () => process.env.NODE_ENV === "production";

@Controller("auth")
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @Get("google")
  startGoogleSignIn(@Res() response: HttpResponse) {
    const flow = this.authService.createGoogleAuthorizationUrl();
    const value = encodeURIComponent(
      this.authService.oauthCookieValue({
        state: flow.state,
        nonce: flow.nonce,
        verifier: flow.verifier,
      }),
    );
    response.setHeader(
      "Set-Cookie",
      `${this.authService.oauthCookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${production() ? "; Secure" : ""}`,
    );
    return response.redirect(flow.url);
  }

  @Get("google/callback")
  async finishGoogleSignIn(@Req() request: HttpRequest, @Res() response: HttpResponse) {
    if (typeof request.query.error === "string") {
      this.logger.warn(`Google sign-in was declined or rejected: ${request.query.error}`);
      return response.redirect(
        `${this.authService.frontendOrigin}/login?error=google_signin_failed`,
      );
    }
    const code = typeof request.query.code === "string" ? request.query.code : "";
    const state = typeof request.query.state === "string" ? request.query.state : "";
    const oauth = this.authService.readOauthCookie(request.headers.cookie);
    try {
      if (!code || !state || !oauth)
        throw new UnauthorizedException("Google sign-in could not be verified.");
      const result = await this.authService.finishGoogleSignIn(code, oauth, state);
      const secure = production() ? "; Secure" : "";
      response.setHeader("Set-Cookie", [
        `${this.authService.sessionCookieName}=${encodeURIComponent(result.sessionToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${result.maxAge}${secure}`,
        `${this.authService.oauthCookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`,
      ]);
      return response.redirect(`${this.authService.frontendOrigin}/workspace`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Google sign-in failed (code: ${Boolean(code)}, state: ${Boolean(state)}, oauth cookie: ${Boolean(oauth)}): ${message}`,
        error instanceof Error ? error.stack : undefined,
      );
      return response.redirect(
        `${this.authService.frontendOrigin}/login?error=google_signin_failed`,
      );
    }
  }

  @Get("me")
  async currentUser(@Req() request: HttpRequest) {
    const user = await this.authService.getUserFromCookie(request.headers.cookie);
    return { user };
  }

  @Post("logout")
  async logout(@Req() request: HttpRequest, @Res() response: HttpResponse) {
    await this.authService.logout(request.headers.cookie);
    response.setHeader(
      "Set-Cookie",
      `${this.authService.sessionCookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${production() ? "; Secure" : ""}`,
    );
    return response.status(200).json({ success: true });
  }
}

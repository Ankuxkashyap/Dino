import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthService } from "./auth.service";

export type AuthenticatedUser = { id: string; email: string; name: string | null };
export type AuthenticatedRequest = { headers: { cookie?: string }; user: AuthenticatedUser };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const origin = (request.headers as { origin?: string }).origin;
    const method = (request as { method?: string }).method;
    if (
      origin &&
      method &&
      !["GET", "HEAD", "OPTIONS"].includes(method) &&
      origin !== this.authService.frontendOrigin &&
      !(process.env.NODE_ENV !== "production" && origin === "http://localhost:3001")
    ) {
      throw new ForbiddenException("Request origin is not allowed.");
    }
    const user = await this.authService.getUserFromCookie(request.headers.cookie);
    if (!user) throw new UnauthorizedException("Sign in to continue.");
    request.user = user;
    return true;
  }
}

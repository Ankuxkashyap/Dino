import "reflect-metadata";
import "dotenv/config";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const configuredLevels = (process.env.LOG_LEVELS ?? "log,error,warn,debug,verbose")
    .split(",")
    .map((level) => level.trim())
    .filter((level): level is "log" | "error" | "warn" | "debug" | "verbose" =>
      ["log", "error", "warn", "debug", "verbose"].includes(level),
    );
  const app = await NestFactory.create(AppModule, { logger: configuredLevels });
  app.enableCors({
    origin:
      process.env.NODE_ENV === "production"
        ? [process.env.FRONTEND_ORIGIN ?? "http://localhost:3000"]
        : [process.env.FRONTEND_ORIGIN ?? "http://localhost:3000", "http://localhost:3001"],
    credentials: true,
  });
  console.log("cwd:", process.cwd());
  console.log("GOOGLE_CLIENT_ID set?", !!process.env.GOOGLE_CLIENT_ID);
  console.log("DATABASE_URL set?", !!process.env.DATABASE_URL);
  console.log("FRONTEND_ORIGIN set?", !!process.env.FRONEND_ORIGIN);
  console.log("GOOGLE_CLIENT_SECRET set?", !!process.env.GOOGLE_CLIENT_SECRET);
  await app.listen(4000);
  new Logger("Bootstrap").log("Backend listening on http://localhost:4000");
}

bootstrap();

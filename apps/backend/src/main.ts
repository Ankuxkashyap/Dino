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
    origin: ["http://localhost:3000", "http://localhost:3001"],
  });
  await app.listen(4000);
  new Logger("Bootstrap").log("Backend listening on http://localhost:4000");
}

bootstrap();

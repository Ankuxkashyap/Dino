import { Module } from "@nestjs/common";
import { WorkspaceService } from "./workspace.service";
import { WorkspaceController } from "./workspace.controller";
import { AuthModule } from "../auth/auth.module";

@Module({
  controllers: [WorkspaceController],
  imports: [AuthModule],
  providers: [WorkspaceService],
  exports: [WorkspaceService],
})
export class WorkspaceModule {}

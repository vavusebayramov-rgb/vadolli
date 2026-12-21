import { Module } from '@nestjs/common';
import { OffersModule } from '../offers/offers.module';
import { AssistantController } from './assistant.controller';
import { AssistantService } from './assistant.service';
import { McpController } from './mcp.controller';

@Module({
  imports: [OffersModule],
  controllers: [AssistantController, McpController],
  providers: [AssistantService],
})
export class AssistantModule {}

import { Module } from '@nestjs/common';
import { OffersModule } from '../offers/offers.module';
import { RequestsController } from './requests.controller';
import { RequestsService } from './requests.service';

@Module({
  imports: [OffersModule],
  controllers: [RequestsController],
  providers: [RequestsService],
})
export class RequestsModule {}

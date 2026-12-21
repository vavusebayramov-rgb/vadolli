import { Module } from '@nestjs/common';
import { OffersModule } from '../offers/offers.module';
import { RatingsController } from './ratings.controller';
import { RatingsService } from './ratings.service';

@Module({
  imports: [OffersModule],
  controllers: [RatingsController],
  providers: [RatingsService],
})
export class RatingsModule {}

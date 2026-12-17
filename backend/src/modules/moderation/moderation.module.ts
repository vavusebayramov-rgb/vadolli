import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Offer } from '../offers/offer.entity';
import { OffersModule } from '../offers/offers.module';
import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';

@Module({
  imports: [TypeOrmModule.forFeature([Offer]), OffersModule],
  controllers: [ModerationController],
  providers: [ModerationService],
})
export class ModerationModule {}

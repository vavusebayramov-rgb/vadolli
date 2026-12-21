import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthUser, CurrentUser, isModerator } from '../../common/current-user.decorator';
import { UuidParam } from '../../common/uuid.pipe';
import { Authenticated } from '../auth/auth.decorators';
import { RateOfferDto } from './rating.dto';
import { RatingsService } from './ratings.service';

const RatingId = {
  transform(value: string) {
    if (!/^[1-9][0-9]{0,17}$/.test(value)) throw new NotFoundException('Rəy tapılmadı.');
    return value;
  },
};

@ApiTags('ratings')
@Controller('offers/:id/ratings')
export class RatingsController {
  constructor(private readonly ratings: RatingsService) {}

  @Get()
  list(@Param('id', UuidParam) id: string, @CurrentUser() user?: AuthUser) {
    return this.ratings.list(id, user);
  }

  @Authenticated('Qiymətləndirmək üçün hesabına daxil ol.')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(200)
  @Post()
  rate(@Param('id', UuidParam) id: string, @Body() body: RateOfferDto, @CurrentUser() user: AuthUser) {
    return this.ratings.rate(id, user, body.stars, body.text ?? '');
  }

  @Authenticated()
  @HttpCode(204)
  @Delete(':ratingId')
  async remove(@Param('id', UuidParam) id: string, @Param('ratingId', RatingId) ratingId: string, @CurrentUser() user: AuthUser) {
    await this.ratings.remove(id, ratingId, user, isModerator(user));
  }
}

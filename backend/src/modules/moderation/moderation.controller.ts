import { BadRequestException, Body, Controller, Get, HttpCode, NotFoundException, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/current-user.decorator';
import { UuidParam } from '../../common/uuid.pipe';
import { Roles } from '../auth/auth.decorators';
import { OfferDecisionDto, ReportDecisionDto } from './moderation.dto';
import { ModerationService } from './moderation.service';

const ReportId = {
  transform(value: string) {
    if (!/^[1-9][0-9]{0,17}$/.test(value)) throw new NotFoundException('Şikayət tapılmadı.');
    return value;
  },
};

@ApiTags('moderation')
@Roles('moderator')
@Controller('moderation')
export class ModerationController {
  constructor(private readonly moderation: ModerationService) {}

  @Get('queue')
  queue(@CurrentUser() user: AuthUser) {
    return this.moderation.queue(user);
  }

  @Get('history')
  history() {
    return this.moderation.history();
  }

  @HttpCode(200)
  @Post('offers/:id/decision')
  decide(@Param('id', UuidParam) id: string, @Body() body: OfferDecisionDto, @CurrentUser() user: AuthUser) {
    if (body.decision === 'rejected' && !body.reason) throw new BadRequestException('İmtina səbəbi məcburidir.');
    return this.moderation.decideOffer(id, user, body.decision, body.reason ?? '');
  }

  @Get('reports')
  reports(@CurrentUser() user: AuthUser) {
    return this.moderation.reports(user);
  }

  @HttpCode(200)
  @Post('reports/:id/decision')
  decideReport(@Param('id', ReportId) id: string, @Body() body: ReportDecisionDto, @CurrentUser() user: AuthUser) {
    return this.moderation.decideReport(id, user, body.decision);
  }
}

import { Body, Controller, Get, Header, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthUser, CurrentUser } from '../../common/current-user.decorator';
import { UuidParam } from '../../common/uuid.pipe';
import { Authenticated } from '../auth/auth.decorators';
import { CreateRequestDto, RequestStatusDto } from './request.dto';
import { RequestsService } from './requests.service';

const RequestId = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException('Sorğu tapılmadı.') });

@ApiTags('requests')
@Controller()
export class RequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Authenticated('Sorğu göndərmək üçün hesabına daxil ol.')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('offers/:id/requests')
  create(@Param('id', UuidParam) id: string, @Body() body: CreateRequestDto, @CurrentUser() user: AuthUser) {
    return this.requests.create(id, user, body);
  }

  @Authenticated()
  @Header('Cache-Control', 'no-store')
  @Get('requests/mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.requests.mine(user);
  }

  @Authenticated()
  @Header('Cache-Control', 'no-store')
  @Get('requests/incoming')
  incoming(@CurrentUser() user: AuthUser) {
    return this.requests.incoming(user);
  }

  @Authenticated()
  @HttpCode(200)
  @Post('requests/:id/status')
  status(@Param('id', RequestId) id: string, @Body() body: RequestStatusDto, @CurrentUser() user: AuthUser) {
    return this.requests.setStatus(id, user, body.status, body.note ?? '');
  }
}

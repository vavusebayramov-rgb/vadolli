import { Body, Controller, Delete, Get, Header, HttpCode, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AuthUser, CurrentUser } from '../../common/current-user.decorator';
import { UuidParam } from '../../common/uuid.pipe';
import { Authenticated } from '../auth/auth.decorators';
import { CreateOfferDto, CreateReportDto, ListOffersQuery, UpdateOfferDto } from './offer.dto';
import { OffersService } from './offers.service';

@ApiTags('offers')
@Controller('offers')
export class OffersController {
  constructor(private readonly offers: OffersService) {}

  @Get()
  list(@Query() query: ListOffersQuery, @CurrentUser() user?: AuthUser) {
    return this.offers.list(query, user);
  }

  @Authenticated()
  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.offers.mine(user);
  }

  @Get(':id')
  findOne(@Param('id', UuidParam) id: string, @CurrentUser() user?: AuthUser) {
    return this.offers.findOne(id, user);
  }

  @Get(':id/compare')
  compare(@Param('id', UuidParam) id: string, @CurrentUser() user?: AuthUser) {
    return this.offers.compare(id, user);
  }

  @Get(':id/photo')
  async photo(
    @Param('id', UuidParam) id: string,
    @Query('t') token: string | undefined,
    @Res() res: Response,
    @CurrentUser() user?: AuthUser,
  ) {
    const p = await this.offers.photo(id, user, token);
    res.setHeader('Content-Type', p.mime);
    res.setHeader('Cache-Control', p.isPublic ? 'public, max-age=86400, immutable' : 'private, no-store');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.end(p.data);
  }

  @Authenticated('Elan əlavə etmək üçün hesabına daxil ol.')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post()
  create(@Body() body: CreateOfferDto, @CurrentUser() user: AuthUser) {
    return this.offers.create(body, user);
  }

  @Authenticated()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Patch(':id')
  update(@Param('id', UuidParam) id: string, @Body() body: UpdateOfferDto, @CurrentUser() user: AuthUser) {
    return this.offers.update(id, body, user);
  }

  @Authenticated()
  @Delete(':id')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  async remove(@Param('id', UuidParam) id: string, @CurrentUser() user: AuthUser) {
    await this.offers.remove(id, user);
  }

  @Authenticated('Şikayət üçün hesabına daxil ol.')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post(':id/reports')
  report(@Param('id', UuidParam) id: string, @Body() body: CreateReportDto, @CurrentUser() user: AuthUser) {
    return this.offers.report(id, user, body.category, body.detail ?? '');
  }
}

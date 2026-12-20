import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { DeveloperGuard } from '../auth/developer.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateSuggestionDto, SuggestionStatusDto } from './dto/suggestion.dto';
import { SuggestionsService } from './suggestions.service';

/** Ten suggestions an hour per client is plenty and stops flooding. */
const POST_LIMIT = { default: { limit: 10, ttl: 60 * 60_000 } };

/**
 * Players send suggestions and see their own; the developer
 * (DEVELOPER_EMAILS) reviews all of them.
 */
@Controller('suggestions')
@UseGuards(JwtAuthGuard)
export class SuggestionsController {
  constructor(private readonly suggestions: SuggestionsService) {}

  @Post()
  @UseGuards(ThrottlerGuard)
  @Throttle(POST_LIMIT)
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateSuggestionDto) {
    return this.suggestions.create(u.id, dto.text);
  }

  @Get('mine')
  mine(@CurrentUser() u: AuthUser) {
    return this.suggestions.mine(u.id);
  }

  @Get()
  @UseGuards(DeveloperGuard)
  all() {
    return this.suggestions.all();
  }

  @Patch(':id')
  @UseGuards(DeveloperGuard)
  setStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuggestionStatusDto,
  ) {
    return this.suggestions.setStatus(id, dto.status);
  }

  @Delete(':id')
  @UseGuards(DeveloperGuard)
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.suggestions.remove(id);
  }
}

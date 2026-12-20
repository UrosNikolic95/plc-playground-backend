import { Transform } from 'class-transformer';
import { IsIn, IsString, Length } from 'class-validator';
import {
  SUGGESTION_STATUSES,
  type SuggestionStatus,
} from '../suggestion.entity';

export const SUGGESTION_MIN = 5;
export const SUGGESTION_MAX = 2000;

export class CreateSuggestionDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(SUGGESTION_MIN, SUGGESTION_MAX, {
    message: `A suggestion must be ${SUGGESTION_MIN} to ${SUGGESTION_MAX} characters long.`,
  })
  text!: string;
}

export class SuggestionStatusDto {
  @IsIn(SUGGESTION_STATUSES)
  status!: SuggestionStatus;
}

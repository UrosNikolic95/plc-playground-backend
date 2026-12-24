import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';

export const NAME_MAX = 60;
/** How many workspaces one skills page may show. */
export const MAX_SHOWN = 6;

const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

export class SkillProfileDto {
  @Trim()
  @IsString()
  @Length(1, NAME_MAX, {
    message: `Enter a first name of up to ${NAME_MAX} characters.`,
  })
  firstName!: string;

  @Trim()
  @IsString()
  @Length(1, NAME_MAX, {
    message: `Enter a last name of up to ${NAME_MAX} characters.`,
  })
  lastName!: string;

  @IsBoolean()
  isPublic!: boolean;

  /** In the order they should appear. */
  @IsArray()
  @ArrayMaxSize(MAX_SHOWN, {
    message: `You can show up to ${MAX_SHOWN} workspaces.`,
  })
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  workspaceIds!: string[];
}

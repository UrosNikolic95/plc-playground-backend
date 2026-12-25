import { Transform, Type } from 'class-transformer';
import {
  IsHexadecimal,
  IsString,
  IsUUID,
  Length,
  ValidateNested,
} from 'class-validator';
import { SaveDto } from '../../saves/dto/save.dto';

const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

export class CreateDebugMissionDto {
  @IsUUID()
  workspaceId!: string;

  /** Of the workspace as the author copied it. */
  @IsHexadecimal()
  @Length(64, 64)
  version!: string;

  @Trim()
  @IsString()
  @Length(3, 80, { message: 'Enter a title of 3 to 80 characters.' })
  title!: string;

  @Trim()
  @IsString()
  @Length(5, 1000, {
    message: 'Describe the problem in 5 to 1000 characters.',
  })
  brief!: string;

  /** The machine with the faults in it. */
  @ValidateNested()
  @Type(() => SaveDto)
  data!: SaveDto;
}

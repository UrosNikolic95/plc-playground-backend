import { Transform } from 'class-transformer';
import { IsBoolean, IsString, Length } from 'class-validator';

export class WorkspaceNameDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 60)
  name!: string;
}

export class WorkspaceChecksDto {
  @IsBoolean()
  passed!: boolean;
}

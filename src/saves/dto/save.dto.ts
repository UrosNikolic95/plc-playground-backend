import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const PORT_KEY = /^\d+\.[A-Za-z0-9+]+$/;

export class SavedItemDto {
  @IsInt()
  @Min(1)
  id!: number;

  @IsString()
  @MaxLength(20)
  t!: string;

  @IsNumber()
  @Min(-100)
  @Max(5000)
  x!: number;

  @IsNumber()
  @Min(-100)
  @Max(5000)
  y!: number;

  /** Part settings: tank level, valve/pump piping, level-switch mode. */
  @IsOptional()
  @IsObject()
  o?: Record<string, unknown>;

  /** Kept only in debugging missions. */
  @IsOptional()
  @IsBoolean()
  broken?: boolean;
}

export class SavedWireDto {
  @IsInt()
  @Min(1)
  id!: number;

  @IsString()
  @Matches(PORT_KEY)
  a!: string;

  @IsString()
  @Matches(PORT_KEY)
  b!: string;

  /** Index into the wire colour table (0 = auto). */
  @IsInt()
  @Min(0)
  @Max(6)
  c!: number;

  /** Kept only in debugging missions. */
  @IsOptional()
  @IsBoolean()
  burnt?: boolean;
}

export class SaveDto {
  @IsArray()
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => SavedItemDto)
  items!: SavedItemDto[];

  @IsArray()
  @ArrayMaxSize(3000)
  @ValidateNested({ each: true })
  @Type(() => SavedWireDto)
  wires!: SavedWireDto[];

  @IsString()
  @MaxLength(20000)
  prog!: string;

  @IsBoolean()
  run!: boolean;
}

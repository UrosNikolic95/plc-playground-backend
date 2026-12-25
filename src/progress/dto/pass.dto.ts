import { IsInt, Max, Min } from 'class-validator';

export class PassDto {
  /** Workmanship of the passing build, as graded by the game: 1 to 3 stars. */
  @IsInt()
  @Min(1)
  @Max(3)
  stars!: number;
}

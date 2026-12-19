import { IsString, Length, Matches } from 'class-validator';

export class CredentialsDto {
  @IsString()
  @Length(3, 40)
  @Matches(/^[a-zA-Z0-9_.-]+$/, {
    message: 'username may only contain letters, digits, _ . and -',
  })
  username!: string;

  @IsString()
  @Length(6, 200)
  password!: string;
}

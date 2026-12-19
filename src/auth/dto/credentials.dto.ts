import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';

export const PASSWORD_MIN = 8;

export class RegisterDto {
  @IsString()
  @Length(3, 40)
  @Matches(/^[a-zA-Z0-9_.-]+$/, {
    message: 'username may only contain letters, digits, _ . and -',
  })
  username!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(PASSWORD_MIN, 200)
  password!: string;
}

export class LoginDto {
  /** Username or email address. */
  @IsString()
  @Length(3, 254)
  login!: string;

  @IsString()
  @MaxLength(200)
  password!: string;
}

export class EmailDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

export class TokenDto {
  @IsString()
  @Length(10, 200)
  token!: string;
}

export class ResetPasswordDto extends TokenDto {
  @IsString()
  @Length(PASSWORD_MIN, 200)
  password!: string;
}

export class ChangePasswordDto {
  @IsString()
  @MaxLength(200)
  currentPassword!: string;

  @IsString()
  @Length(PASSWORD_MIN, 200)
  newPassword!: string;
}

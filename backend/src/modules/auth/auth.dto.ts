import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches } from 'class-validator';

export class CredentialsDto {
  @ApiProperty({ example: 'satici_ali', description: '3–24 simvol: hərf, rəqəm, _' })
  @IsString({ message: 'Hesab adı və şifrə tələb olunur.' })
  @Matches(/^[a-zA-Z0-9_]{3,24}$/, { message: '3–24 simvolluq hesab adı seç (hərf, rəqəm, _).' })
  username: string;

  @ApiProperty({ example: 'uzun-sinaq-sifresi', minLength: 12 })
  @IsString({ message: 'Hesab adı və şifrə tələb olunur.' })
  @Length(12, 128, { message: 'Şifrə ən azı 12 simvol olmalıdır.' })
  password: string;
}

export class SocialLoginDto {
  @ApiProperty({ description: 'Google və ya Apple-dan alınmış OpenID Connect ID token (JWT)' })
  @IsString({ message: 'Giriş token-i tələb olunur.' })
  @Length(20, 8192, { message: 'Giriş token-i yanlışdır.' })
  idToken: string;
}

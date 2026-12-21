import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { ROLES } from '../../common/constants';

export class SetRoleDto {
  @ApiProperty({ enum: ROLES })
  @IsIn(ROLES as unknown as string[], { message: 'Rolu seç.' })
  role: 'user' | 'moderator' | 'admin';
}

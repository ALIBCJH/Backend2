import { IsString, IsOptional, Length } from 'class-validator';

export class CreateGroupDto {
  @IsString()
  @Length(2, 255)
  name: string;

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  description?: string;
}

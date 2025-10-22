import { IsOptional, IsString } from 'class-validator';

export class ApplyAdminDto {
  @IsOptional()
  @IsString()
  message?: string; // optional note from applicant
}

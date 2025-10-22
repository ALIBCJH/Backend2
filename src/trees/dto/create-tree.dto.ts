import { IsOptional, IsString, IsDateString, IsNotEmpty } from 'class-validator';

export class CreateTreeDto {
  @IsNotEmpty()
  @IsString()
  species: string | string[];

  @IsNotEmpty()
  @IsString()
  latitude: string;

  @IsNotEmpty()
  @IsString()
  longitude: string;

  @IsNotEmpty()
  @IsDateString()
  dateOfPlanting: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}

export class TreeResponseDto {
  id: number;
  species: string;
  latitude: number;
  longitude: number;
  dateOfPlanting: Date;
  imageUrl?: string | null;
}

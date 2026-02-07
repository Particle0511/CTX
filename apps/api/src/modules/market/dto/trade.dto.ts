import { IsString, IsInt, Min } from 'class-validator';

export class TradeAssetDto {
  @IsString()
  userId: string; // Who is buying?

  @IsString()
  playerId: string; // Who are they buying?

  @IsInt()
  @Min(1)
  quantity: number; // How many? (Must be at least 1)
}

import { IsIn, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAdjustmentDto {
  @Type(() => Number)
  @IsInt()
  product_id: number;

  @IsIn(['addition', 'damage', 'loss'])
  type: 'addition' | 'damage' | 'loss';

  @Type(() => Number)
  @IsNumber()
  @Min(0.0001)
  quantity: number;

  @IsString()
  @IsOptional()
  note?: string;
}

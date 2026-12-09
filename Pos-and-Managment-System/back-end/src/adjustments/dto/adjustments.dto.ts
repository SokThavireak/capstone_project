import { IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { HasDecimalPlaces } from '../../common/has-decimal-places';

export class CreateAdjustmentDto {
  @Type(() => Number)
  @IsInt()
  product_id: number;

  @IsIn(['addition', 'damage', 'loss'])
  type: 'addition' | 'damage' | 'loss';

  @Type(() => Number)
  @IsNumber()
  @Min(0.0001)
  @Max(9999999999.9999)
  @HasDecimalPlaces(4)
  quantity: number;

  @IsString()
  @IsOptional()
  note?: string;
}

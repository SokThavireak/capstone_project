import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { HasDecimalPlaces } from '../../common/has-decimal-places';

export class CheckoutItemDto {
  @Type(() => Number)
  @IsInt()
  product_id: number;

  @Type(() => Number)
  @IsNumber()
  @HasDecimalPlaces(4)
  @Min(0.0001)
  quantity: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  discount?: number;

  @IsIn(['percent', 'fixed'])
  @IsOptional()
  discountType?: 'percent' | 'fixed';
}

export class CreateSaleDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemDto)
  items: CheckoutItemDto[];

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  global_discount?: number;

  @IsIn(['percent', 'fixed'])
  @IsOptional()
  global_discount_type?: 'percent' | 'fixed';

  @IsString()
  @IsOptional()
  customer_name?: string;

  @IsString()
  @IsOptional()
  customer_phone?: string;

  @IsIn(['direct', 'tailoring'])
  @IsOptional()
  order_type?: 'direct' | 'tailoring';

  @IsString()
  @IsOptional()
  pickup_date?: string;

  @IsString()
  @IsOptional()
  tailoring_note?: string;

  @IsIn(['cash', 'khqr', 'card'])
  @IsOptional()
  payment_method?: 'cash' | 'khqr' | 'card';

  @IsBoolean()
  @IsOptional()
  khqr_confirmed?: boolean;

  @IsBoolean()
  @IsOptional()
  card_confirmed?: boolean;

  @Type(() => Number)
  @IsNumber()
  @HasDecimalPlaces(2)
  @Min(0)
  @IsOptional()
  expected_total_usd?: number;

  @Type(() => Number)
  @IsNumber()
  @HasDecimalPlaces(2)
  @Min(0)
  @IsOptional()
  cash_tendered_usd?: number;

  @Type(() => Number)
  @IsNumber()
  @HasDecimalPlaces(0)
  @Min(0)
  @IsOptional()
  cash_tendered_khr?: number;

  @IsIn(['USD', 'KHR'])
  @IsOptional()
  change_currency?: 'USD' | 'KHR';

  @Type(() => Number)
  @IsNumber()
  @Min(3500)
  @Max(5000)
  @IsOptional()
  exchange_rate?: number;

  @IsString()
  @IsOptional()
  idempotency_key?: string;
}

export class ReturnLineItemDto {
  @Type(() => Number)
  @IsInt()
  sale_line_id: number;

  @Type(() => Number)
  @IsNumber()
  @HasDecimalPlaces(4)
  @Min(0.0001)
  quantity: number;
}

export class CreateReturnDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique((item: ReturnLineItemDto) => item?.sale_line_id)
  @ValidateNested({ each: true })
  @Type(() => ReturnLineItemDto)
  items: ReturnLineItemDto[];

  @IsString()
  @IsOptional()
  reason?: string;

  @IsIn(['USD', 'KHR'])
  @IsOptional()
  payout_currency?: 'USD' | 'KHR';

  @IsString()
  @IsOptional()
  idempotency_key?: string;
}

export class RejectRefundDto {
  @IsString()
  @IsOptional()
  reason?: string;
}

export class UpdateFulfillmentDto {
  @IsIn(['completed', 'pending', 'in_progress', 'ready', 'delivered'])
  @IsNotEmpty()
  fulfillment_status: string;
}

export class CreateExchangeDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemDto)
  items: CheckoutItemDto[];

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  global_discount?: number;

  @IsIn(['percent', 'fixed'])
  @IsOptional()
  global_discount_type?: 'percent' | 'fixed';

  @IsString()
  @IsOptional()
  reason?: string;

  @IsIn(['cash', 'khqr', 'card'])
  @IsOptional()
  payment_method?: 'cash' | 'khqr' | 'card';

  @IsBoolean()
  @IsOptional()
  khqr_confirmed?: boolean;

  @IsBoolean()
  @IsOptional()
  card_confirmed?: boolean;

  @Type(() => Number)
  @IsNumber()
  @HasDecimalPlaces(2)
  @Min(0)
  @IsOptional()
  expected_additional_usd?: number;

  @Type(() => Number)
  @IsNumber()
  @HasDecimalPlaces(2)
  @Min(0)
  @IsOptional()
  cash_tendered_usd?: number;

  @Type(() => Number)
  @IsNumber()
  @HasDecimalPlaces(0)
  @Min(0)
  @IsOptional()
  cash_tendered_khr?: number;

  @IsIn(['USD', 'KHR'])
  @IsOptional()
  change_currency?: 'USD' | 'KHR';

  @Type(() => Number)
  @IsNumber()
  @Min(3500)
  @Max(5000)
  @IsOptional()
  exchange_rate?: number;

  @IsString()
  @IsOptional()
  idempotency_key?: string;
}

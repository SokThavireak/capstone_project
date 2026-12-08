import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UpsertUnitDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  code: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  base_unit?: number | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0.0001)
  @IsOptional()
  conversion_factor?: number;
}

export class UpsertCategoryDto {
  @IsString()
  @IsNotEmpty()
  code: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  status?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  parent_id?: number | null;
}

export class UpsertColorDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  code: string;
}

export class UpsertProductDto {
  @IsString()
  @IsNotEmpty()
  code: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  cost?: number;

  @IsString()
  @IsOptional()
  unit?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  purchase_unit?: number | null;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  sale_unit?: number | null;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  category_id?: number | null;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  color_id?: number | null;

  @IsString()
  @IsOptional()
  image?: string;

  @IsBoolean()
  @IsOptional()
  isPinned?: boolean;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  is_service?: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  stock?: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  alert_quantity?: number;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  barcode_type_id?: number | null;
}

export class ImportProductsDto {
  @IsString()
  @IsNotEmpty()
  csv: string;
}

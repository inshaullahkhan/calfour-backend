import { IsString, IsNumber, IsOptional } from 'class-validator';
export class CreateProductDto {
  @IsString()
  name: string;

  @IsNumber()
  price: number;

  // Add other fields as needed, with validation
}

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsNumber()
  price?: number;

  // Add other fields as needed, with validation
}
import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateObsInstanceDto {
  @ApiProperty({ example: 'My OBS' })
  @IsString()
  @IsNotEmpty()
  displayName: string;

  @ApiProperty({ example: 'localhost' })
  @IsString()
  @IsNotEmpty()
  host: string;

  @ApiProperty({ example: 4455, required: false })
  @IsInt()
  @Min(1)
  @Max(65535)
  @IsOptional()
  port?: number;

  @ApiProperty({ example: 'secret', required: false })
  @IsString()
  @IsOptional()
  password?: string;
}

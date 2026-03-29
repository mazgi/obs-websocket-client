import { ApiProperty } from '@nestjs/swagger';

export class ObsInstanceEntity {
  @ApiProperty()
  id: string;

  @ApiProperty()
  displayName: string;

  @ApiProperty()
  host: string;

  @ApiProperty()
  port: number;

  @ApiProperty({ required: false, nullable: true })
  password: string | null;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

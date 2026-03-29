import { PartialType } from '@nestjs/swagger';
import { CreateObsInstanceDto } from './create-obs-instance.dto';

export class UpdateObsInstanceDto extends PartialType(CreateObsInstanceDto) {}

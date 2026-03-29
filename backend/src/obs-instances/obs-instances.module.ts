import { Module } from '@nestjs/common';
import { ObsInstancesController } from './obs-instances.controller';
import { ObsInstancesService } from './obs-instances.service';

@Module({
  controllers: [ObsInstancesController],
  providers: [ObsInstancesService],
})
export class ObsInstancesModule {}

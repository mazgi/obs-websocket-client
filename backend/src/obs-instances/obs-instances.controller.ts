import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateObsInstanceDto } from './dto/create-obs-instance.dto';
import { UpdateObsInstanceDto } from './dto/update-obs-instance.dto';
import { ObsInstanceEntity } from './entities/obs-instance.entity';
import { ObsInstancesService } from './obs-instances.service';

@ApiTags('obs-instances')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('obs-instances')
export class ObsInstancesController {
  constructor(private readonly obsInstancesService: ObsInstancesService) {}

  @Post()
  @ApiOperation({ summary: 'Create an OBS instance' })
  @ApiResponse({ status: 201, type: ObsInstanceEntity })
  create(
    @Request() req: { user: { userId: string } },
    @Body() dto: CreateObsInstanceDto,
  ): Promise<ObsInstanceEntity> {
    return this.obsInstancesService.create(req.user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List OBS instances owned by the authenticated user' })
  @ApiResponse({ status: 200, type: [ObsInstanceEntity] })
  findAll(
    @Request() req: { user: { userId: string } },
  ): Promise<ObsInstanceEntity[]> {
    return this.obsInstancesService.findAllByUser(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an OBS instance by ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, type: ObsInstanceEntity })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Not found' })
  findOne(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
  ): Promise<ObsInstanceEntity> {
    return this.obsInstancesService.findOne(id, req.user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an OBS instance' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, type: ObsInstanceEntity })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Not found' })
  update(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
    @Body() dto: UpdateObsInstanceDto,
  ): Promise<ObsInstanceEntity> {
    return this.obsInstancesService.update(id, req.user.userId, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an OBS instance' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Not found' })
  remove(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
  ): Promise<ObsInstanceEntity> {
    return this.obsInstancesService.remove(id, req.user.userId);
  }
}

import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { I18nContext } from 'nestjs-i18n';
import { PrismaService } from '../prisma/prisma.service';
import { CreateObsInstanceDto } from './dto/create-obs-instance.dto';
import { UpdateObsInstanceDto } from './dto/update-obs-instance.dto';

@Injectable()
export class ObsInstancesService {
  constructor(private readonly prisma: PrismaService) {}

  private t(key: string, args?: Record<string, unknown>): string {
    const i18n = I18nContext.current();
    return i18n ? i18n.t(key, { args }) : key;
  }

  async create(userId: string, dto: CreateObsInstanceDto) {
    return this.prisma.obsInstance.create({ data: { ...dto, userId } });
  }

  async findAllByUser(userId: string) {
    return this.prisma.obsInstance.findMany({ where: { userId } });
  }

  async findOne(id: string, userId: string) {
    const instance = await this.prisma.obsInstance.findUnique({ where: { id } });
    if (!instance) {
      throw new NotFoundException(this.t('obs-instances.NOT_FOUND', { id }));
    }
    if (instance.userId !== userId) {
      throw new ForbiddenException(this.t('obs-instances.NOT_OWNER'));
    }
    return instance;
  }

  async update(id: string, userId: string, dto: UpdateObsInstanceDto) {
    const instance = await this.prisma.obsInstance.findUnique({ where: { id } });
    if (!instance) {
      throw new NotFoundException(this.t('obs-instances.NOT_FOUND', { id }));
    }
    if (instance.userId !== userId) {
      throw new ForbiddenException(this.t('obs-instances.NOT_OWNER'));
    }
    return this.prisma.obsInstance.update({ where: { id }, data: dto });
  }

  async remove(id: string, userId: string) {
    const instance = await this.prisma.obsInstance.findUnique({ where: { id } });
    if (!instance) {
      throw new NotFoundException(this.t('obs-instances.NOT_FOUND', { id }));
    }
    if (instance.userId !== userId) {
      throw new ForbiddenException(this.t('obs-instances.NOT_OWNER'));
    }
    return this.prisma.obsInstance.delete({ where: { id } });
  }
}

import { BadRequestException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { NotificationTipo } from './entities/notification-tipo.entity';
import { CreateNotificationTipoDto } from './dto/create-notification-tipo.dto';
import { UpdateNotificationTipoDto } from './dto/update-notification-tipo.dto';

@Injectable()
export class NotificationTipoService {
  private readonly logger = new Logger('NotificationTipoService')
  constructor(
    @InjectRepository(NotificationTipo)
    private readonly notificationTipoRepository: Repository<NotificationTipo>,
  ){}

  /** El código no se repite entre los tipos vigentes. id: el tipo que se edita */
  private async validarCodigo(codigo: string | undefined, id?: number) {
    if (codigo === undefined) return;
    const repetido = await this.notificationTipoRepository.exists({
      where: { codigo, flag: true, ...(id ? { id: Not(id) } : {}) },
    });
    if (repetido) throw new BadRequestException(`Ya existe un tipo de notificación con el código "${codigo}"`);
  }

  async create(createNotificationTipoDto: CreateNotificationTipoDto) {
    await this.validarCodigo(createNotificationTipoDto.codigo);
    try {
      const tipo = this.notificationTipoRepository.create(createNotificationTipoDto);
      await this.notificationTipoRepository.save(tipo);
      return { ok: true, id: tipo.id, msg: 'creado con exito' };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  /** Todos los tipos vigentes (activos e inactivos) */
  async findAll() {
    return await this.notificationTipoRepository.find({ where: { flag: true }, order: { id: 'ASC' } });
  }

  async findOne(id: number) {
    const tipo = await this.notificationTipoRepository.findOneBy({ id, flag: true });
    if (!tipo) throw new NotFoundException(`No existe el tipo de notificación ${id}`);
    return tipo;
  }

  async update(id: number, updateNotificationTipoDto: UpdateNotificationTipoDto) {
    await this.findOne(id);
    await this.validarCodigo(updateNotificationTipoDto.codigo, id);
    const tipo = await this.notificationTipoRepository.preload({ id, ...updateNotificationTipoDto });
    if (!tipo) throw new NotFoundException(`No existe el tipo de notificación ${id}`);
    try {
      await this.notificationTipoRepository.save(tipo);
      return { ok: true, msg: 'actualizado con exito' };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  /** Borrado lógico (flag = false) */
  async remove(id: number) {
    await this.findOne(id);
    await this.notificationTipoRepository.update(id, { flag: false });
    return { ok: true, msg: 'eliminado con exito' };
  }

  private handleDBExceptions(error: any) {
    if (error.code === '23505') throw new BadRequestException(error.detail);
    this.logger.error(error);
    throw new InternalServerErrorException('No se pudo guardar el tipo de notificación');
  }
}

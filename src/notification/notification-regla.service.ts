import { BadRequestException, ForbiddenException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationRegla } from './entities/notification-regla.entity';
import { NotificationTipo } from './entities/notification-tipo.entity';
import { CreateNotificationReglaDto } from './dto/create-notification-regla.dto';
import { UpdateNotificationReglaDto } from './dto/update-notification-regla.dto';
import { User } from 'src/user/entities/user.entity';
import { EmpresaSucursal } from 'src/empresa-sucursal/entities/empresa-sucursal.entity';

/** Reglas de notificación de la empresa del usuario logueado */
@Injectable()
export class NotificationReglaService {
  private readonly logger = new Logger('NotificationReglaService')
  constructor(
    @InjectRepository(NotificationRegla)
    private readonly notificationReglaRepository: Repository<NotificationRegla>,
    @InjectRepository(NotificationTipo)
    private readonly notificationTipoRepository: Repository<NotificationTipo>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(EmpresaSucursal)
    private readonly empresaSucursalRepository: Repository<EmpresaSucursal>,
  ){}

  /** Empresa y sucursal del usuario logueado; sin empresa no puede tener reglas. id_sucursal 0 = todas */
  private async empresaDe(id_user: number) {
    const user = await this.userRepository.findOne({ where: { id: id_user }, select: { id: true, id_empresa: true, id_sucursal: true } });
    if (!user?.id_empresa) throw new BadRequestException('Tu usuario no tiene una empresa asignada');
    return { id_empresa: user.id_empresa, id_sucursal: user.id_sucursal ?? 0 };
  }

  /**
   * Un usuario con sucursal propia solo registra reglas en su sucursal. permitida: además, la sucursal que la regla
   * ya tenía (al editar se puede dejar como estaba). Con id_sucursal 0 (todas las sucursales) no hay límite.
   */
  private validarSucursalDelUsuario(id_sucursal: number | null | undefined, sucursalUsuario: number, permitida?: number | null) {
    if (!sucursalUsuario || id_sucursal === undefined) return;
    if ((id_sucursal ?? null) === (permitida ?? null) && permitida !== undefined) return;
    if (id_sucursal !== sucursalUsuario) throw new ForbiddenException('Solo puedes registrar reglas en tu sucursal');
  }

  private async validarSucursal(id_sucursal?: number | null) {
    if (!id_sucursal) return;
    const existe = await this.empresaSucursalRepository.exists({ where: { id: id_sucursal, flag: true } });
    if (!existe) throw new BadRequestException('La sucursal no existe');
  }

  /** Regla de la empresa del usuario (las de otra empresa no se ven) */
  private async reglaDe(id: number, id_empresa: number) {
    const regla = await this.notificationReglaRepository.findOneBy({ id, id_empresa });
    if (!regla) throw new NotFoundException(`No existe la regla ${id}`);
    return regla;
  }

  async create(dto: CreateNotificationReglaDto, id_user: number) {
    const { id_empresa, id_sucursal } = await this.empresaDe(id_user);
    // Con sucursal propia, si no la envía, la regla queda en su sucursal
    if (id_sucursal && dto.id_sucursal === undefined) dto.id_sucursal = id_sucursal;
    this.validarSucursalDelUsuario(dto.id_sucursal, id_sucursal);
    const tipo = await this.notificationTipoRepository.exists({ where: { id: dto.id_tipo_notification, flag: true } });
    if (!tipo) throw new BadRequestException('El tipo de notificación no existe');
    await this.validarSucursal(dto.id_sucursal);
    try {
      const regla = this.notificationReglaRepository.create({ ...dto, id_empresa });
      await this.notificationReglaRepository.save(regla);
      return { ok: true, id: regla.id, msg: 'creado con exito' };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  /** Reglas de un tipo de notificación en la empresa del usuario */
  async findByTipo(id_tipo_notification: number, id_user: number) {
    const { id_empresa } = await this.empresaDe(id_user);
    return await this.notificationReglaRepository.find({ where: { id_tipo_notification, id_empresa }, order: { id: 'ASC' } });
  }

  async update(id: number, dto: UpdateNotificationReglaDto, id_user: number) {
    const { id_empresa, id_sucursal } = await this.empresaDe(id_user);
    const actual = await this.reglaDe(id, id_empresa);
    this.validarSucursalDelUsuario(dto.id_sucursal, id_sucursal, actual.id_sucursal);
    await this.validarSucursal(dto.id_sucursal);
    try {
      await this.notificationReglaRepository.update(id, dto);
      return { ok: true, msg: 'actualizado con exito' };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  /** La tabla no tiene flag: la regla se borra */
  async remove(id: number, id_user: number) {
    const { id_empresa } = await this.empresaDe(id_user);
    await this.reglaDe(id, id_empresa);
    await this.notificationReglaRepository.delete(id);
    return { ok: true, msg: 'eliminado con exito' };
  }

  private handleDBExceptions(error: any) {
    this.logger.error(error);
    throw new InternalServerErrorException('No se pudo guardar la regla de notificación');
  }
}

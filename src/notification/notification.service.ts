import { BadRequestException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationTipo } from './entities/notification-tipo.entity';
import { NotificationRegla } from './entities/notification-regla.entity';
import { NotificationDestinatario } from './entities/notification-destinatario.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { User } from 'src/user/entities/user.entity';
import { Persona } from 'src/persona/entities/persona.entity';
import { avataresPorPersona } from 'src/persona/avatar-persona';
import { GuardarDestinatariosDto } from './dto/guardar-destinatarios.dto';

/** users.id_estado de un usuario activo */
const ID_ESTADO_USUARIO_ACTIVO = 1;

/** Notificaciones de la empresa del usuario logueado */
@Injectable()
export class NotificationService {
  private readonly logger = new Logger('NotificationService')
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(NotificationTipo)
    private readonly notificationTipoRepository: Repository<NotificationTipo>,
    @InjectRepository(NotificationRegla)
    private readonly notificationReglaRepository: Repository<NotificationRegla>,
    @InjectRepository(NotificationDestinatario)
    private readonly notificationDestinatarioRepository: Repository<NotificationDestinatario>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Persona)
    private readonly personaRepository: Repository<Persona>,
  ){}

  /** Empresa del usuario logueado; sin empresa no puede tener notificaciones */
  private async empresaDe(id_user: number) {
    const user = await this.userRepository.findOne({ where: { id: id_user }, select: { id: true, id_empresa: true } });
    if (!user?.id_empresa) throw new BadRequestException('Tu usuario no tiene una empresa asignada');
    return user.id_empresa;
  }

  /** El tipo existe y la regla (si viene) es de la empresa y del mismo tipo */
  private async validar(id_empresa: number, id_tipo_notification: number | undefined, id_regla: number | null | undefined) {
    if (id_tipo_notification !== undefined) {
      const tipo = await this.notificationTipoRepository.exists({ where: { id: id_tipo_notification, flag: true } });
      if (!tipo) throw new BadRequestException('El tipo de notificación no existe');
    }
    if (id_regla) {
      const regla = await this.notificationReglaRepository.findOneBy({ id: id_regla, id_empresa });
      if (!regla) throw new BadRequestException('La regla no existe');
      if (regla.id_tipo_notification !== id_tipo_notification) throw new BadRequestException('La regla es de otro tipo de notificación');
    }
  }

  private async notificacionDe(id: number, id_empresa: number) {
    const notificacion = await this.notificationRepository.findOneBy({ id, id_empresa });
    if (!notificacion) throw new NotFoundException(`No existe la notificación ${id}`);
    return notificacion;
  }

  async create(dto: CreateNotificationDto, id_user: number) {
    const id_empresa = await this.empresaDe(id_user);
    await this.validar(id_empresa, dto.id_tipo_notification, dto.id_regla);
    try {
      const notificacion = this.notificationRepository.create({ ...dto, id_empresa });
      await this.notificationRepository.save(notificacion);
      return { ok: true, id: notificacion.id, msg: 'creado con exito' };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  /** Todas las de la empresa, las más nuevas primero */
  async findAll(id_user: number) {
    const id_empresa = await this.empresaDe(id_user);
    return await this.notificationRepository.find({ where: { id_empresa }, order: { id: 'DESC' } });
  }

  async findOne(id: number, id_user: number) {
    return await this.notificacionDe(id, await this.empresaDe(id_user));
  }

  async update(id: number, dto: UpdateNotificationDto, id_user: number) {
    const id_empresa = await this.empresaDe(id_user);
    const actual = await this.notificacionDe(id, id_empresa);
    // La regla se compara con el tipo final (el que viene o el que ya tenía)
    const id_tipo = dto.id_tipo_notification ?? actual.id_tipo_notification;
    const id_regla = dto.id_regla !== undefined ? dto.id_regla : actual.id_regla;
    if (dto.id_tipo_notification !== undefined || dto.id_regla !== undefined) await this.validar(id_empresa, id_tipo, id_regla);
    try {
      await this.notificationRepository.update(id, dto);
      return { ok: true, msg: 'actualizado con exito' };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  /** La tabla no tiene flag: se borra. No si ya tiene destinatarios (quedarían huérfanos) */
  async remove(id: number, id_user: number) {
    await this.notificacionDe(id, await this.empresaDe(id_user));
    const conDestinatarios = await this.notificationDestinatarioRepository.exists({ where: { id_notification: id } });
    if (conDestinatarios) throw new BadRequestException('No se puede eliminar: la notificación ya tiene destinatarios');
    await this.notificationRepository.delete(id);
    return { ok: true, msg: 'eliminado con exito' };
  }

  /** Usuarios que pueden recibir notificaciones: los activos de la empresa del usuario logueado, con su foto */
  async usuariosDestinatarios(id_user: number) {
    const id_empresa = await this.empresaDe(id_user);
    const usuarios = await this.userRepository.find({
      where: { id_empresa, id_estado: ID_ESTADO_USUARIO_ACTIVO, flag: true },
      select: { id: true, nombres: true, apellidos: true, usuario: true, label_rol: true, id_empl: true },
      order: { nombres: 'ASC', apellidos: 'ASC' },
    });
    const avatares = await avataresPorPersona(this.personaRepository, usuarios.map((u) => u.id_empl));
    return usuarios.map(({ id_empl, ...u }) => ({ ...u, avatar: avatares.get(id_empl) ?? null }));
  }

  /** Ids de los usuarios que reciben la notificación */
  async findDestinatarios(id: number, id_user: number) {
    await this.notificacionDe(id, await this.empresaDe(id_user));
    const filas = await this.notificationDestinatarioRepository.find({ where: { id_notification: id }, select: { id: true, id_user: true } });
    return filas.map((f) => f.id_user);
  }

  /** Deja como destinatarios exactamente a ids_user: agrega los nuevos y quita los que ya no están */
  async guardarDestinatarios(id: number, dto: GuardarDestinatariosDto, id_user: number) {
    const id_empresa = await this.empresaDe(id_user);
    await this.notificacionDe(id, id_empresa);
    const { ids_user } = dto;
    if (ids_user.length) {
      const validos = await this.userRepository.count({ where: { id: In(ids_user), id_empresa, id_estado: ID_ESTADO_USUARIO_ACTIVO, flag: true } });
      if (validos !== ids_user.length) throw new BadRequestException('Solo se pueden elegir usuarios activos de tu empresa');
    }
    const actuales = (await this.findDestinatarios(id, id_user)) as number[];
    const aQuitar = actuales.filter((u) => !ids_user.includes(u));
    const aAgregar = ids_user.filter((u) => !actuales.includes(u));
    try {
      if (aQuitar.length) await this.notificationDestinatarioRepository.delete({ id_notification: id, id_user: In(aQuitar) });
      if (aAgregar.length) {
        await this.notificationDestinatarioRepository.save(aAgregar.map((u) => this.notificationDestinatarioRepository.create({ id_notification: id, id_user: u })));
      }
      return { ok: true, msg: 'destinatarios actualizados', total: ids_user.length };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  private handleDBExceptions(error: any) {
    this.logger.error(error);
    throw new InternalServerErrorException('No se pudo guardar la notificación');
  }
}

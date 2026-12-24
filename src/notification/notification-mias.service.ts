import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationTipo } from './entities/notification-tipo.entity';
import { NotificationDestinatario } from './entities/notification-destinatario.entity';
import { LeerNotificacionesDto } from './dto/leer-notificaciones.dto';
import { NotificationGateway } from './notification.gateway';

/** id_canal "dentro del sistema" (el mismo que usa NotificationEnvioCron) */
const ID_CANAL_SISTEMA = 0;
/** Las últimas que se muestran en la campanita */
const MAXIMO = 30;

type MiNotificacionRaw = {
  id_destinatario: number;
  id_notification: number;
  titulo: string;
  mensaje: string | null;
  prioridad: string | null;
  fecha_programada: Date | null;
  leido: boolean | number;
  fecha_lectura: Date | null;
  nombre_tipo: string | null;
  icono: string | null;
};

/** Notificaciones que le llegaron al usuario logueado (campanita del Topbar) */
@Injectable()
export class NotificationMiasService {
  constructor(
    @InjectRepository(NotificationDestinatario)
    private readonly notificationDestinatarioRepository: Repository<NotificationDestinatario>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  /** Las que tienen un envío del sistema (id_canal 0) ENVIADO y con al menos un intento, sin archivar; las más nuevas primero, y cuántas no leyó */
  async misNotificaciones(id_user: number) {
    const base = () => this.notificationDestinatarioRepository.createQueryBuilder('d')
      .innerJoin(Notification, 'n', 'n.id = d.id_notification')
      .leftJoin(NotificationTipo, 't', 't.id = n.id_tipo_notification')
      .where('d.id_user = :id_user', { id_user })
      .andWhere('d.archivado = 0')
      .andWhere(
        'EXISTS (SELECT 1 FROM notification_envio e WHERE e.id_destinatario = d.id AND e.id_canal = :canal AND e.intentos >= 1 AND e.estado = :estado)',
        { canal: ID_CANAL_SISTEMA, estado: 'ENVIADO' },
      );
    const filas = await base()
      .select('d.id', 'id_destinatario')
      .addSelect('n.id', 'id_notification')
      .addSelect('n.titulo', 'titulo')
      .addSelect('n.mensaje', 'mensaje')
      .addSelect('n.prioridad', 'prioridad')
      .addSelect('n.fecha_programada', 'fecha_programada')
      .addSelect('d.leido', 'leido')
      .addSelect('d.fecha_lectura', 'fecha_lectura')
      .addSelect('t.nombre', 'nombre_tipo')
      .addSelect('t.icono', 'icono')
      .orderBy('d.id', 'DESC')
      .limit(MAXIMO)
      .getRawMany<MiNotificacionRaw>();
    const no_leidas = await base().andWhere('d.leido = 0').getCount();
    return {
      lista: filas.map((f) => ({ ...f, id_destinatario: Number(f.id_destinatario), id_notification: Number(f.id_notification), leido: !!f.leido })),
      no_leidas,
    };
  }

  /**
   * Marca como leídas las del usuario (sin ids: todas), en notification_destinatario.
   * El envío no cambia de estado: la campanita solo muestra los ENVIADO y, si pasara a LEIDO, desaparecería.
   */
  async leer(dto: LeerNotificacionesDto, id_user: number) {
    const ids = dto.ids_destinatario;
    const filas = await this.notificationDestinatarioRepository.find({
      where: { id_user, leido: false, ...(ids?.length ? { id: In(ids) } : {}) },
      select: { id: true },
    });
    const idsDestinatario = filas.map((f) => f.id!);
    if (!idsDestinatario.length) return { ok: true, leidas: 0 };
    await this.notificationDestinatarioRepository.update({ id: In(idsDestinatario) }, { leido: true, fecha_lectura: new Date() });
    this.notificationGateway.avisarLeidas(id_user);
    return { ok: true, leidas: idsDestinatario.length };
  }
}

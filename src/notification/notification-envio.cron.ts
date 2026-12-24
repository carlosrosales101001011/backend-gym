import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationTipo } from './entities/notification-tipo.entity';
import { NotificationDestinatario } from './entities/notification-destinatario.entity';
import { NotificationEnvio } from './entities/notification-envio.entity';
import { NotificationPreferencia } from './entities/notification-preferencia.entity';
import { NotificationGateway } from './notification.gateway';

/** id_canal cuando el usuario no tiene preferencias para ese tipo: 0 = dentro del sistema (sin canal externo) */
const ID_CANAL_SISTEMA = 0;
/** Destinatarios que se procesan por vuelta (el resto queda para el minuto siguiente) */
const LOTE = 500;

type DestinatarioPendiente = { id_destinatario: number; id_user: number; id_tipo_notification: number };

/**
 * Cada minuto pasa a notification_envio a los destinatarios de las notificaciones que ya tocan
 * (fecha_programada vencida o sin fecha) y que todavía no tienen envío.
 * - Canal del sistema (0): se entrega en el acto (la campanita del Topbar), así que nace ENVIADO con 1 intento,
 *   y se avisa por socket a esos usuarios (NotificationGateway).
 * - Otros canales: nacen en PENDIENTE; mandarlos por correo, WhatsApp, etc. es otro paso.
 */
@Injectable()
export class NotificationEnvioCron {
  private readonly logger = new Logger('NotificationEnvioCron');
  /** Evita que dos vueltas se pisen si una tarda más de un minuto */
  private ejecutando = false;

  constructor(
    @InjectRepository(NotificationDestinatario)
    private readonly notificationDestinatarioRepository: Repository<NotificationDestinatario>,
    @InjectRepository(NotificationEnvio)
    private readonly notificationEnvioRepository: Repository<NotificationEnvio>,
    @InjectRepository(NotificationPreferencia)
    private readonly notificationPreferenciaRepository: Repository<NotificationPreferencia>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  /** Corre cada minuto; también se puede llamar al crear notificaciones para entregarlas sin esperar */
  @Cron(CronExpression.EVERY_MINUTE, { name: 'notificaciones-envio' })
  async generarEnvios() {
    if (this.ejecutando) return;
    this.ejecutando = true;
    try {
      const pendientes = await this.destinatariosPendientes();
      if (!pendientes.length) return;
      const canales = await this.canalesPorUsuarioYTipo(pendientes);
      const envios = pendientes.flatMap(({ id_destinatario, id_user, id_tipo_notification }) =>
        (canales.get(`${id_user}-${id_tipo_notification}`) ?? [ID_CANAL_SISTEMA])
          .map((id_canal) => this.notificationEnvioRepository.create(
            id_canal === ID_CANAL_SISTEMA
              ? { id_destinatario, id_canal, estado: 'ENVIADO', intentos: 1, fecha_envio: new Date() }
              : { id_destinatario, id_canal },
          )),
      );
      if (envios.length) await this.notificationEnvioRepository.save(envios, { chunk: 100 });
      // Campanita en vivo para los que recibieron por el sistema
      const destinatariosSistema = new Set(envios.filter((e) => e.id_canal === ID_CANAL_SISTEMA).map((e) => e.id_destinatario));
      this.notificationGateway.avisarNuevas(pendientes.filter((p) => destinatariosSistema.has(p.id_destinatario)).map((p) => p.id_user));
      const delSistema = envios.filter((e) => e.id_canal === ID_CANAL_SISTEMA).length;
      this.logger.log(`${envios.length} envíos para ${pendientes.length} destinatarios: ${delSistema} ENVIADOS en el sistema, ${envios.length - delSistema} en PENDIENTE`);
    } catch (error) {
      this.logger.error('No se pudieron generar los envíos de notificaciones', (error as Error)?.stack);
    } finally {
      this.ejecutando = false;
    }
  }

  /** Destinatarios sin ningún envío, de notificaciones que ya tocan y cuyo tipo está activo */
  private async destinatariosPendientes(): Promise<DestinatarioPendiente[]> {
    const filas = await this.notificationDestinatarioRepository.createQueryBuilder('d')
      .innerJoin(Notification, 'n', 'n.id = d.id_notification')
      .innerJoin(NotificationTipo, 't', 't.id = n.id_tipo_notification AND t.is_active = 1 AND t.flag = 1')
      .leftJoin(NotificationEnvio, 'e', 'e.id_destinatario = d.id')
      .where('e.id IS NULL')
      .andWhere('(n.fecha_programada IS NULL OR n.fecha_programada <= :ahora)', { ahora: new Date() })
      .select('d.id', 'id_destinatario')
      .addSelect('d.id_user', 'id_user')
      .addSelect('n.id_tipo_notification', 'id_tipo_notification')
      .orderBy('d.id', 'ASC')
      .limit(LOTE)
      .getRawMany<DestinatarioPendiente>();
    return filas.map((f) => ({ id_destinatario: Number(f.id_destinatario), id_user: Number(f.id_user), id_tipo_notification: Number(f.id_tipo_notification) }));
  }

  /**
   * Canales de cada usuario para cada tipo ("idUser-idTipo" → ids de canal), según notification_preferencia.
   * Si el usuario tiene preferencias para ese tipo, solo las habilitadas (todas apagadas = no se le envía).
   * Si no tiene ninguna, no aparece en el Map y se usa el canal del sistema.
   */
  private async canalesPorUsuarioYTipo(pendientes: DestinatarioPendiente[]) {
    const idsUser = [...new Set(pendientes.map((p) => p.id_user))];
    const preferencias = await this.notificationPreferenciaRepository.find({ where: { id_user: In(idsUser) } });
    const canales = new Map<string, number[]>();
    for (const p of preferencias) {
      const clave = `${p.id_user}-${p.id_tipo_notification}`;
      const lista = canales.get(clave) ?? [];
      if (p.habilitado && p.id_canal !== undefined && !lista.includes(p.id_canal)) lista.push(p.id_canal);
      canales.set(clave, lista);
    }
    return canales;
  }
}

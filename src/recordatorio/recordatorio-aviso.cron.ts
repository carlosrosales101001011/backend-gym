import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Notification } from 'src/notification/entities/notification.entity';
import { NotificationTipo } from 'src/notification/entities/notification-tipo.entity';
import { NotificationDestinatario } from 'src/notification/entities/notification-destinatario.entity';
import { RecordatorioDestinatario } from 'src/recordatorio_destinatario/entities/recordatorio_destinatario.entity';
import { RecordatorioProgramacion, type RecurrenciaRecordatorio } from 'src/recordatorio_programacion/entities/recordatorio_programacion.entity';
import { RecordatorioHistorial } from 'src/recordatorio_historial/entities/recordatorio_historial.entity';
import { Recordatorio } from './entities/recordatorio.entity';
import { NotificationEnvioCron } from 'src/notification/notification-envio.cron';

/** Código del tipo de notificación con el que avisan los recordatorios (notification_tipo.codigo) */
export const CODIGO_TIPO_NOTIFICACION_RECORDATORIO = 'RECORDATORIO';
/** referencia_tipo de la notificación: id_referencia es el id del recordatorio */
const REFERENCIA_RECORDATORIO = 'recordatorio';
/** Avisos que se procesan por vuelta (el resto queda para el minuto siguiente) */
const LOTE = 200;

/** Fecha del aviso siguiente según la recurrencia (null si no se repite) */
export const siguienteFecha = (fecha: Date, recurrencia: RecurrenciaRecordatorio): Date | null => {
  const siguiente = new Date(fecha);
  if (recurrencia === 'DIARIA') siguiente.setDate(siguiente.getDate() + 1);
  else if (recurrencia === 'SEMANAL') siguiente.setDate(siguiente.getDate() + 7);
  else if (recurrencia === 'MENSUAL') siguiente.setMonth(siguiente.getMonth() + 1);
  else if (recurrencia === 'ANUAL') siguiente.setFullYear(siguiente.getFullYear() + 1);
  else return null;
  return siguiente;
};

/**
 * Cada minuto busca los avisos de recordatorio_programacion PENDIENTES cuya fecha_programada ya llegó
 * (la del minuto actual o una que se pasó porque el back estuvo apagado) y, por cada uno, en una transacción:
 * - Recordatorio ACTIVO: crea la notificación (tipo RECORDATORIO) con sus notification_destinatario
 *   (los recordatorio_destinatario PENDIENTES); NotificationEnvioCron la entrega luego a la campanita.
 *   Anota AVISADO en el historial.
 * - Recordatorio PAUSADO: no avisa (el aviso queda CANCELADO), pero si se repite se programa el siguiente.
 * - FINALIZADO o CANCELADO: el aviso queda CANCELADO.
 * Si se repite, programa el siguiente aviso (siempre en el futuro); si es de una vez, el recordatorio queda FINALIZADO.
 * Si creó notificaciones, dispara en el acto NotificationEnvioCron: llegan a la campanita (por socket) sin esperar otro minuto.
 */
@Injectable()
export class RecordatorioAvisoCron {
  private readonly logger = new Logger('RecordatorioAvisoCron');
  /** Evita que dos vueltas se pisen si una tarda más de un minuto */
  private ejecutando = false;

  constructor(
    @InjectRepository(RecordatorioProgramacion)
    private readonly programacionRepository: Repository<RecordatorioProgramacion>,
    @InjectRepository(NotificationTipo)
    private readonly notificationTipoRepository: Repository<NotificationTipo>,
    private readonly dataSource: DataSource,
    private readonly notificationEnvioCron: NotificationEnvioCron,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE, { name: 'recordatorios-aviso' })
  async avisar() {
    if (this.ejecutando) return;
    this.ejecutando = true;
    try {
      const ahora = new Date();
      const vencidos = await this.programacionRepository.createQueryBuilder('p')
        .where("p.estado = 'PENDIENTE'")
        .andWhere('p.fecha_programada <= :ahora', { ahora })
        .orderBy('p.fecha_programada', 'ASC')
        .take(LOTE)
        .getMany();
      if (!vencidos.length) return;

      const tipo = await this.notificationTipoRepository.findOne({ where: { codigo: CODIGO_TIPO_NOTIFICACION_RECORDATORIO, flag: true }, select: { id: true } });
      if (!tipo?.id) {
        this.logger.warn(`${vencidos.length} avisos de recordatorios esperan: falta el notification_tipo con código ${CODIGO_TIPO_NOTIFICACION_RECORDATORIO}`);
        return;
      }

      let avisados = 0;
      for (const programacion of vencidos) {
        try {
          if (await this.procesar(programacion, tipo.id, ahora)) avisados++;
        } catch (error) {
          this.logger.error(`No se pudo procesar el aviso ${programacion.id} del recordatorio ${programacion.id_recordatorio}`, (error as Error)?.stack);
        }
      }
      this.logger.log(`${vencidos.length} avisos de recordatorios procesados: ${avisados} notificaciones creadas`);
      if (avisados) await this.notificationEnvioCron.generarEnvios();
    } catch (error) {
      this.logger.error('No se pudieron procesar los avisos de recordatorios', (error as Error)?.stack);
    } finally {
      this.ejecutando = false;
    }
  }

  /** Procesa un aviso; devuelve si creó una notificación */
  private procesar(programacion: RecordatorioProgramacion, id_tipo_notification: number, ahora: Date) {
    return this.dataSource.transaction(async (manager) => {
      // Lo toma solo si sigue PENDIENTE (si otra instancia del back ya lo tomó, no hace nada)
      const tomado = await manager.update(RecordatorioProgramacion, { id: programacion.id, estado: 'PENDIENTE' }, { estado: 'EJECUTADO', fecha_ejecucion: ahora });
      if (!tomado.affected) return false;

      const recordatorio = await manager.findOneBy(Recordatorio, { id: programacion.id_recordatorio });
      const activo = recordatorio?.estado === 'ACTIVO';
      if (!activo) await manager.update(RecordatorioProgramacion, { id: programacion.id }, { estado: 'CANCELADO', fecha_ejecucion: null });

      let creada = false;
      if (recordatorio && activo) creada = await this.notificar(manager, recordatorio, programacion, id_tipo_notification);

      // Siguiente aviso (si se repite y el recordatorio no terminó)
      const recurrencia = programacion.recurrencia ?? 'UNA_VEZ';
      if (recordatorio && (activo || recordatorio.estado === 'PAUSADO')) {
        let siguiente = siguienteFecha(programacion.fecha_programada!, recurrencia);
        while (siguiente && siguiente <= ahora) siguiente = siguienteFecha(siguiente, recurrencia);
        if (siguiente) {
          await manager.save(RecordatorioProgramacion, manager.create(RecordatorioProgramacion, {
            id_recordatorio: recordatorio.id,
            fecha_programada: siguiente,
            recurrencia,
            clave_unica: `${recordatorio.id}-${siguiente.toISOString()}`,
          }));
        } else if (activo) {
          await manager.update(Recordatorio, { id: recordatorio.id }, { estado: 'FINALIZADO' });
        }
      }
      return creada;
    });
  }

  /** Crea la notificación del aviso para los destinatarios pendientes del recordatorio y anota AVISADO */
  private async notificar(manager: EntityManager, recordatorio: Recordatorio, programacion: RecordatorioProgramacion, id_tipo_notification: number) {
    const destinatarios = await manager.find(RecordatorioDestinatario, { where: { id_recordatorio: recordatorio.id, estado: 'PENDIENTE' }, select: { id_user: true } });
    const idsUser = [...new Set(destinatarios.map((d) => d.id_user!))];
    if (!idsUser.length) return false;

    const notificacion = await manager.save(Notification, manager.create(Notification, {
      id_empresa: recordatorio.id_empresa,
      id_tipo_notification,
      id_regla: null,
      titulo: recordatorio.titulo,
      mensaje: recordatorio.descripcion ?? null,
      prioridad: recordatorio.prioridad ?? null,
      referencia_tipo: REFERENCIA_RECORDATORIO,
      id_referencia: recordatorio.id,
      fecha_programada: programacion.fecha_programada,
    }));
    await manager.save(NotificationDestinatario, idsUser.map((id_user) => manager.create(NotificationDestinatario, { id_notification: notificacion.id, id_user })));
    await manager.save(RecordatorioHistorial, manager.create(RecordatorioHistorial, {
      id_recordatorio: recordatorio.id,
      id_user: null,
      accion: 'AVISADO',
      detalle: `Notificación ${notificacion.id} para ${idsUser.length} destinatario(s)`,
    }));
    return true;
  }
}

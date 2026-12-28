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
import { Terminologia } from 'src/terminologia/entities/terminologia.entity';

/** Código del tipo de notificación con el que avisan los recordatorios (notification_tipo.codigo) */
export const CODIGO_TIPO_NOTIFICACION_RECORDATORIO = 'RECORDATORIO';
/** referencia_tipo de la notificación: id_referencia es el id del recordatorio */
const REFERENCIA_RECORDATORIO = 'recordatorio';
/** Avisos que se procesan por vuelta (el resto queda para el minuto siguiente) */
const LOTE = 200;

/** Un aviso que llegó: el recordatorio, su fecha y a quiénes avisar */
type AvisoListo = { recordatorio: Recordatorio; fecha: Date; idsUser: number[] };
/** Los avisos que van en una misma notificación y sus destinatarios */
export type GrupoAvisos = { avisos: AvisoListo[]; idsUser: number[] };

/**
 * Junta en un grupo los avisos del mismo tipo y la misma fecha y hora de cada usuario (misma empresa):
 * cada usuario recibe una sola notificación con todos. Los usuarios con exactamente los mismos avisos
 * comparten la notificación; así nadie ve recordatorios de otro
 */
export const agruparAvisos = (avisos: AvisoListo[]): GrupoAvisos[] => {
  // usuario + empresa + tipo + fecha → sus avisos
  const porUsuario = new Map<string, { id_user: number; avisos: AvisoListo[] }>();
  for (const aviso of avisos) {
    for (const id_user of aviso.idsUser) {
      const clave = `${id_user}|${aviso.recordatorio.id_empresa}|${aviso.recordatorio.id_tipo}|${aviso.fecha.getTime()}`;
      const grupo = porUsuario.get(clave) ?? { id_user, avisos: [] };
      grupo.avisos.push(aviso);
      porUsuario.set(clave, grupo);
    }
  }
  // Mismo conjunto de avisos → una notificación para todos esos usuarios
  const porAvisos = new Map<string, GrupoAvisos>();
  for (const { id_user, avisos: suyos } of porUsuario.values()) {
    const ordenados = [...suyos].sort((a, b) => a.recordatorio.id! - b.recordatorio.id!);
    const clave = ordenados.map((a) => a.recordatorio.id).join(',');
    const grupo = porAvisos.get(clave) ?? { avisos: ordenados, idsUser: [] };
    grupo.idsUser.push(id_user);
    porAvisos.set(clave, grupo);
  }
  return [...porAvisos.values()];
};

/** Título y mensaje: uno solo es el recordatorio tal cual; varios, "N recordatorios de <tipo>" y "título (descripción), ..." */
export const textoGrupo = ({ avisos }: GrupoAvisos, labelTipo: string) => {
  if (avisos.length === 1) return { titulo: avisos[0].recordatorio.titulo!, mensaje: avisos[0].recordatorio.descripcion ?? null };
  const titulo = `${avisos.length} recordatorios de ${labelTipo || 'un mismo tipo'}`;
  const lista = avisos.map(({ recordatorio: { titulo: t, descripcion } }) => descripcion ? `${t} (${descripcion})` : t).join(', ');
  return { titulo, mensaje: lista };
};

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
 * - Recordatorio ACTIVO: queda listo para avisar a sus recordatorio_destinatario PENDIENTES.
 *   Al final, los avisos del mismo tipo y la misma fecha y hora de cada usuario van en UNA notificación
 *   (tipo RECORDATORIO; ver agruparAvisos), con sus notification_destinatario; NotificationEnvioCron la entrega
 *   luego a la campanita. Cada recordatorio anota AVISADO en el historial.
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
    @InjectRepository(Terminologia)
    private readonly terminologiaRepository: Repository<Terminologia>,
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

      const listos: AvisoListo[] = [];
      for (const programacion of vencidos) {
        try {
          const aviso = await this.procesar(programacion, ahora);
          if (aviso) listos.push(aviso);
        } catch (error) {
          this.logger.error(`No se pudo procesar el aviso ${programacion.id} del recordatorio ${programacion.id_recordatorio}`, (error as Error)?.stack);
        }
      }

      let avisados = 0;
      for (const grupo of agruparAvisos(listos)) {
        try {
          await this.notificar(grupo, tipo.id);
          avisados++;
        } catch (error) {
          this.logger.error(`No se pudo notificar a los usuarios ${grupo.idsUser.join(', ')} (recordatorios ${grupo.avisos.map((a) => a.recordatorio.id).join(', ')})`, (error as Error)?.stack);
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

  /** Procesa un aviso; si hay que avisar, devuelve el recordatorio, la fecha y sus destinatarios pendientes */
  private procesar(programacion: RecordatorioProgramacion, ahora: Date) {
    return this.dataSource.transaction(async (manager): Promise<AvisoListo | null> => {
      // Lo toma solo si sigue PENDIENTE (si otra instancia del back ya lo tomó, no hace nada)
      const tomado = await manager.update(RecordatorioProgramacion, { id: programacion.id, estado: 'PENDIENTE' }, { estado: 'EJECUTADO', fecha_ejecucion: ahora });
      if (!tomado.affected) return null;

      const recordatorio = await manager.findOneBy(Recordatorio, { id: programacion.id_recordatorio });
      const activo = recordatorio?.estado === 'ACTIVO';
      if (!activo) await manager.update(RecordatorioProgramacion, { id: programacion.id }, { estado: 'CANCELADO', fecha_ejecucion: null });

      let aviso: AvisoListo | null = null;
      if (recordatorio && activo) {
        const destinatarios = await manager.find(RecordatorioDestinatario, { where: { id_recordatorio: recordatorio.id, estado: 'PENDIENTE' }, select: { id_user: true } });
        const idsUser = [...new Set(destinatarios.map((d) => d.id_user!))];
        if (idsUser.length) aviso = { recordatorio, fecha: programacion.fecha_programada!, idsUser };
      }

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
      return aviso;
    });
  }

  /**
   * Crea la notificación de un grupo (uno o varios avisos del mismo tipo y fecha) para sus usuarios y anota AVISADO
   * en cada recordatorio. Con un solo aviso, id_referencia es ese recordatorio; con varios, null
   */
  private async notificar(grupo: GrupoAvisos, id_tipo_notification: number) {
    const [{ recordatorio: primero, fecha }] = grupo.avisos;
    const labelTipo = grupo.avisos.length > 1
      ? (await this.terminologiaRepository.findOne({ where: { id: primero.id_tipo }, select: { id: true, valor: true } }))?.valor ?? ''
      : '';
    const { titulo, mensaje } = textoGrupo(grupo, labelTipo);
    await this.dataSource.transaction(async (manager: EntityManager) => {
      const notificacion = await manager.save(Notification, manager.create(Notification, {
        id_empresa: primero.id_empresa,
        id_tipo_notification,
        id_regla: null,
        titulo,
        mensaje,
        prioridad: primero.prioridad ?? null,
        referencia_tipo: REFERENCIA_RECORDATORIO,
        id_referencia: grupo.avisos.length === 1 ? primero.id : null,
        fecha_programada: fecha,
      }));
      await manager.save(NotificationDestinatario, grupo.idsUser.map((id_user) => manager.create(NotificationDestinatario, { id_notification: notificacion.id, id_user })));
      await manager.save(RecordatorioHistorial, grupo.avisos.map(({ recordatorio }) => manager.create(RecordatorioHistorial, {
        id_recordatorio: recordatorio.id,
        id_user: null,
        accion: 'AVISADO',
        detalle: `Notificación ${notificacion.id} para ${grupo.idsUser.length} destinatario(s)${grupo.avisos.length > 1 ? `, junto con ${grupo.avisos.length - 1} recordatorio(s) del mismo tipo y hora` : ''}`,
      })));
    });
  }
}

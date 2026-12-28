import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Notification } from 'src/notification/entities/notification.entity';
import { NotificationTipo } from 'src/notification/entities/notification-tipo.entity';
import { NotificationDestinatario } from 'src/notification/entities/notification-destinatario.entity';
import { NotificationEnvioCron } from 'src/notification/notification-envio.cron';
import { CODIGO_TIPO_NOTIFICACION_RECORDATORIO } from './recordatorio-aviso.cron';
import { RecordatorioService, hoyLocal, type CumpleanosSucursal } from './recordatorio.service';

/** Hora del aviso de cumpleaños (la misma que muestra el front en Recordatorios) */
export const HORA_AVISO_CUMPLEANOS = 8;
/** referencia_tipo de la notificación: id_referencia es la sucursal (evita repetir el aviso del día) */
const REFERENCIA_CUMPLEANOS = 'cumpleanos';

type PersonaCumpleanos = Omit<CumpleanosSucursal, 'es_usuario'>;
/** Alguien que cumple en la fecha pedida, con los años que cumple */
export type CumpleanosDelDia = PersonaCumpleanos & { edad: number };

const esBisiesto = (anio: number) => (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;

/**
 * Quiénes cumplen años en una fecha y cuántos cumplen. El 29 de febrero, en años no bisiestos, cumple el 28
 * (la misma regla que el front)
 */
export const cumpleanosDelDia = (personas: PersonaCumpleanos[], fecha: Date): CumpleanosDelDia[] => {
  const anio = fecha.getFullYear();
  const mes = fecha.getMonth() + 1;
  const dia = fecha.getDate();
  return personas.flatMap((persona) => {
    const [anioNac, mesNac, diaNac] = persona.fecha_nacimiento.split('-').map(Number);
    const diaEsteAnio = mesNac === 2 && diaNac === 29 && !esBisiesto(anio) ? 28 : diaNac;
    return mesNac === mes && diaEsteAnio === dia ? [{ ...persona, edad: anio - anioNac }] : [];
  });
};

/** Un grupo de cumpleaños = una notificación: víspera o día, de clientes o de colaboradores */
type GrupoCumpleanos = { cuando: 'MANANA' | 'HOY', tipo: PersonaCumpleanos['tipo'] };

const PLURAL_TIPO: Record<PersonaCumpleanos['tipo'], string> = { CLIENTE: 'los clientes', COLABORADOR: 'los colaboradores' };

/** Título del grupo, ej. "Mañana es cumpleaños de los clientes" */
export const tituloCumpleanos = ({ cuando, tipo }: GrupoCumpleanos) =>
  `${cuando === 'MANANA' ? 'Mañana' : 'Hoy'} es cumpleaños de ${PLURAL_TIPO[tipo]}`;

/**
 * "Ana Pérez va a cumplir 30, Juan López va a cumplir 25" (hoy: "cumple 30"). Sin el título: la campanita y el aviso
 * flotante muestran "título: mensaje" → "Mañana es cumpleaños de los clientes: Ana Pérez va a cumplir 30, ..."
 */
export const mensajeCumpleanos = (grupo: GrupoCumpleanos, personas: CumpleanosDelDia[]) =>
  personas.map(({ nombre, edad }) => `${nombre} ${grupo.cuando === 'MANANA' ? 'va a cumplir' : 'cumple'} ${edad}`).join(', ');

/**
 * Avisos de cumpleaños en la campanita (tipo RECORDATORIO). Cada 10 minutos, desde las 08:00 y una vez por día
 * (si el back estuvo apagado a las 08:00, avisa apenas vuelve):
 * por cada sucursal con usuarios activos arma hasta 4 notificaciones, una por grupo con gente
 * (mañana / hoy × clientes / colaboradores, misma regla que GET /recordatorio/cumpleanos),
 * cada una para todos los usuarios activos de esa sucursal. No repite: si ya existe la del grupo de hoy, la salta.
 */
@Injectable()
export class CumpleanosAvisoCron {
  private readonly logger = new Logger('CumpleanosAvisoCron');
  private ejecutando = false;
  /** Último día (yyyy-MM-dd) en que ya se avisó: no vuelve a consultar hasta el día siguiente */
  private ultimoDiaAvisado: string | null = null;

  constructor(
    @InjectRepository(NotificationTipo)
    private readonly notificationTipoRepository: Repository<NotificationTipo>,
    private readonly recordatorioService: RecordatorioService,
    private readonly dataSource: DataSource,
    private readonly notificationEnvioCron: NotificationEnvioCron,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES, { name: 'cumpleanos-aviso' })
  async avisar() {
    const ahora = new Date();
    const hoy = hoyLocal();
    if (this.ejecutando || ahora.getHours() < HORA_AVISO_CUMPLEANOS || this.ultimoDiaAvisado === hoy) return;
    this.ejecutando = true;
    try {
      const tipo = await this.notificationTipoRepository.findOne({ where: { codigo: CODIGO_TIPO_NOTIFICACION_RECORDATORIO, flag: true }, select: { id: true } });
      if (!tipo?.id) {
        this.logger.warn(`Cumpleaños sin avisar: falta el notification_tipo con código ${CODIGO_TIPO_NOTIFICACION_RECORDATORIO}`);
        return;
      }

      const usuarios: { id: number; id_empresa: number; id_sucursal: number }[] = await this.dataSource.query(
        `SELECT id, id_empresa, id_sucursal FROM users
          WHERE flag = 1 AND id_estado = 1 AND id_empresa > 0 AND id_sucursal IS NOT NULL`,
      );
      // Usuarios por sucursal (empresa + sucursal)
      const porSucursal = new Map<string, { id_empresa: number; id_sucursal: number; idsUser: number[] }>();
      for (const { id, id_empresa, id_sucursal } of usuarios) {
        const clave = `${id_empresa}-${id_sucursal}`;
        const grupo = porSucursal.get(clave) ?? { id_empresa, id_sucursal, idsUser: [] };
        grupo.idsUser.push(Number(id));
        porSucursal.set(clave, grupo);
      }

      const fechaAviso = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), HORA_AVISO_CUMPLEANOS, 0, 0);
      const manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
      let creadas = 0;
      for (const sucursal of porSucursal.values()) {
        try {
          creadas += await this.avisarSucursal(sucursal, tipo.id, hoy, fechaAviso, manana);
        } catch (error) {
          this.logger.error(`No se pudieron avisar los cumpleaños de la sucursal ${sucursal.id_sucursal}`, (error as Error)?.stack);
        }
      }
      this.ultimoDiaAvisado = hoy;
      this.logger.log(`Cumpleaños de ${porSucursal.size} sucursal(es): ${creadas} notificaciones creadas`);
      if (creadas) await this.notificationEnvioCron.generarEnvios();
    } catch (error) {
      this.logger.error('No se pudieron avisar los cumpleaños', (error as Error)?.stack);
    } finally {
      this.ejecutando = false;
    }
  }

  /** Crea las notificaciones de los grupos con gente de una sucursal; devuelve cuántas creó */
  private async avisarSucursal(
    { id_empresa, id_sucursal, idsUser }: { id_empresa: number; id_sucursal: number; idsUser: number[] },
    id_tipo_notification: number, hoy: string, fechaAviso: Date, manana: Date,
  ) {
    const personas = await this.recordatorioService.cumpleanosDeSucursal(id_empresa, id_sucursal, hoy);
    const delDia = { HOY: cumpleanosDelDia(personas, fechaAviso), MANANA: cumpleanosDelDia(personas, manana) };
    let creadas = 0;
    for (const cuando of ['MANANA', 'HOY'] as const) {
      for (const tipo of ['CLIENTE', 'COLABORADOR'] as const) {
        const grupo: GrupoCumpleanos = { cuando, tipo };
        const cumplen = delDia[cuando].filter((p) => p.tipo === tipo).sort((a, b) => a.nombre.localeCompare(b.nombre));
        if (!cumplen.length) continue;
        const titulo = tituloCumpleanos(grupo);
        const creada = await this.dataSource.transaction(async (manager) => {
          // Ya avisado hoy (ej. el back se reinició): no se repite
          const existe = await manager.exists(Notification, {
            where: { id_empresa, referencia_tipo: REFERENCIA_CUMPLEANOS, id_referencia: id_sucursal, titulo, fecha_programada: fechaAviso },
          });
          if (existe) return false;
          const notificacion = await manager.save(Notification, manager.create(Notification, {
            id_empresa,
            id_tipo_notification,
            id_regla: null,
            titulo,
            mensaje: mensajeCumpleanos(grupo, cumplen),
            prioridad: null,
            referencia_tipo: REFERENCIA_CUMPLEANOS,
            id_referencia: id_sucursal,
            fecha_programada: fechaAviso,
          }));
          await manager.save(NotificationDestinatario, idsUser.map((id_user) => manager.create(NotificationDestinatario, { id_notification: notificacion.id, id_user })));
          return true;
        });
        if (creada) creadas++;
      }
    }
    return creadas;
  }
}

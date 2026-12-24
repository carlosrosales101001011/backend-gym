import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Not, Repository } from 'typeorm';
import { User } from 'src/user/entities/user.entity';
import { Terminologia } from 'src/terminologia/entities/terminologia.entity';
import { RecordatorioDestinatario } from 'src/recordatorio_destinatario/entities/recordatorio_destinatario.entity';
import { RecordatorioProgramacion, type RecurrenciaRecordatorio } from 'src/recordatorio_programacion/entities/recordatorio_programacion.entity';
import { RecordatorioHistorial } from 'src/recordatorio_historial/entities/recordatorio_historial.entity';
import { Recordatorio, type EstadoRecordatorio, type PrioridadRecordatorio } from './entities/recordatorio.entity';
import { CrearMiRecordatorioDto } from './dto/crear-mi-recordatorio.dto';

/** Terminología de los tipos de recordatorio (entidad / grupo / subgrupo) */
export const TERMINOLOGIA_TIPO_RECORDATORIO = { entidad: 'recordatorio', grupo: 'recordatorio', subgrupo: 'tipo' } as const;

/** Un recordatorio del usuario como lo usa el front (módulo Recordatorios) */
export type MiRecordatorio = {
  id: number;
  titulo: string;
  descripcion: string | null;
  id_tipo: number;
  label_tipo: string;
  prioridad: PrioridadRecordatorio;
  estado: EstadoRecordatorio;
  /** Primer aviso; null si todavía no tiene programación */
  fecha_programada: Date | null;
  recurrencia: RecurrenciaRecordatorio;
  /** Cuándo se pausó (último PAUSADO del historial); null si no está pausado */
  fecha_pausa: Date | null;
};

@Injectable()
export class RecordatorioService {
  constructor(
    @InjectRepository(Recordatorio)
    private readonly recordatorioRepository: Repository<Recordatorio>,
    @InjectRepository(RecordatorioDestinatario)
    private readonly destinatarioRepository: Repository<RecordatorioDestinatario>,
    @InjectRepository(RecordatorioProgramacion)
    private readonly programacionRepository: Repository<RecordatorioProgramacion>,
    @InjectRepository(RecordatorioHistorial)
    private readonly historialRepository: Repository<RecordatorioHistorial>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Terminologia)
    private readonly terminologiaRepository: Repository<Terminologia>,
    private readonly dataSource: DataSource,
  ) {}

  private async empresaDe(id_user: number) {
    const user = await this.userRepository.findOne({ where: { id: id_user }, select: { id: true, id_empresa: true } });
    if (!user?.id_empresa) throw new BadRequestException('Tu usuario no tiene una empresa asignada');
    return user.id_empresa;
  }

  /**
   * Crea un recordatorio para el usuario logueado, en una transacción: el recordatorio (de su empresa),
   * su programación (primer aviso y recurrencia), el usuario como destinatario y "CREADO" en el historial.
   */
  async crearMio(dto: CrearMiRecordatorioDto, id_user: number) {
    const id_empresa = await this.empresaDe(id_user);
    const tipo = await this.terminologiaRepository.findOne({ where: { id: dto.id_tipo, ...TERMINOLOGIA_TIPO_RECORDATORIO, flag: true }, select: { id: true } });
    if (!tipo) throw new BadRequestException('El tipo de recordatorio no existe');
    if (dto.fecha_programada.getTime() <= Date.now()) throw new BadRequestException('La fecha de programación tiene que ser futura');

    const { fecha_programada, recurrencia = 'UNA_VEZ', ...datos } = dto;
    const id = await this.dataSource.transaction(async (manager) => {
      const recordatorio = await manager.save(Recordatorio, manager.create(Recordatorio, {
        ...datos,
        titulo: datos.titulo.trim(),
        descripcion: datos.descripcion?.trim() || null,
        id_empresa,
        id_user_created: id_user,
        origen: 'MANUAL',
      }));
      await manager.save(RecordatorioProgramacion, manager.create(RecordatorioProgramacion, {
        id_recordatorio: recordatorio.id,
        fecha_programada,
        recurrencia,
        clave_unica: `${recordatorio.id}-${fecha_programada.toISOString()}`,
      }));
      await manager.save(RecordatorioDestinatario, manager.create(RecordatorioDestinatario, { id_recordatorio: recordatorio.id, id_user }));
      await manager.save(RecordatorioHistorial, manager.create(RecordatorioHistorial, { id_recordatorio: recordatorio.id, id_user, accion: 'CREADO' }));
      return recordatorio.id!;
    });
    return { ok: true, id };
  }

  /**
   * Recordatorios donde el usuario es destinatario (menos los que descartó y los cancelados), con su primer aviso,
   * recurrencia, nombre del tipo y, si está pausado, desde cuándo. Del más reciente al más antiguo.
   */
  async findMios(id_user: number): Promise<MiRecordatorio[]> {
    const destinos = await this.destinatarioRepository.find({
      where: { id_user, estado: Not('DESCARTADO') },
      select: { id_recordatorio: true },
    });
    const ids = [...new Set(destinos.map((d) => d.id_recordatorio!))];
    if (ids.length === 0) return [];

    const filas = await this.recordatorioRepository
      .createQueryBuilder('r')
      .leftJoin(Terminologia, 't', 't.id = r.id_tipo')
      // Primer aviso de cada recordatorio
      .leftJoin(RecordatorioProgramacion, 'p', 'p.id = (SELECT MIN(p2.id) FROM recordatorio_programacion p2 WHERE p2.id_recordatorio = r.id)')
      // Última vez que se pausó
      .leftJoin(RecordatorioHistorial, 'h', "h.id = (SELECT MAX(h2.id) FROM recordatorio_historial h2 WHERE h2.id_recordatorio = r.id AND h2.accion = 'PAUSADO')")
      .where('r.id IN (:...ids)', { ids })
      .andWhere("r.estado <> 'CANCELADO'")
      .select([
        'r.id AS id', 'r.titulo AS titulo', 'r.descripcion AS descripcion', 'r.id_tipo AS id_tipo', 't.valor AS label_tipo',
        'r.prioridad AS prioridad', 'r.estado AS estado', 'p.fecha_programada AS fecha_programada', 'p.recurrencia AS recurrencia',
        'h.fecha AS fecha_pausa',
      ])
      .orderBy('r.id', 'DESC')
      .getRawMany<MiRecordatorio>();

    return filas.map((f) => ({
      ...f,
      label_tipo: f.label_tipo ?? '',
      recurrencia: f.recurrencia ?? 'UNA_VEZ',
      fecha_pausa: f.estado === 'PAUSADO' ? f.fecha_pausa : null,
    }));
  }
}

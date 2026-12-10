import { UserAuditoriaService } from 'src/user-auditoria/user-auditoria.service';
import type { ContextoAuditoria } from 'src/user-auditoria/dto/create-user-auditoria.dto';
import { BadRequestException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CreatePacienteAlimentacionDto } from './dto/create-paciente_alimentacion.dto';
import { UpdatePacienteAlimentacionDto } from './dto/update-paciente_alimentacion.dto';
import { PacienteAlimentacion } from './entities/paciente_alimentacion.entity';
import { Persona } from 'src/persona/entities/persona.entity';
import { Receta } from 'src/recetas/entities/receta.entity';

const ID_TIPO_CLIENTE = 2;
const TABLA = 'paciente_alimentacion';

/** Plan de alimentación del paciente: cada fila es una receta a una hora del día */
@Injectable()
export class PacienteAlimentacionService {
  private readonly logger = new Logger('PacienteAlimentacionService')
  constructor(
    @InjectRepository(PacienteAlimentacion)
    private readonly alimentacionRepository: Repository<PacienteAlimentacion>,
    @InjectRepository(Persona)
    private readonly personaRepository: Repository<Persona>,
    @InjectRepository(Receta)
    private readonly recetaRepository: Repository<Receta>,
    private readonly auditoriaService: UserAuditoriaService,
  ){}

  async create(createPacienteAlimentacionDto: CreatePacienteAlimentacionDto, auditor: ContextoAuditoria) {
    await this.validar(createPacienteAlimentacionDto);
    try {
      const fila = await this.alimentacionRepository.save(this.alimentacionRepository.create(createPacienteAlimentacionDto));
      await this.auditoriaService.registrarCreate({ ...auditor, tabla: TABLA, id_registro: fila.id }, fila);
      return { ok: true, id: fila.id, msg: 'creado con exito' };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  /** Comidas del paciente ordenadas por hora, con el título de cada receta */
  async findByCliente(id_cli: number) {
    const filas = await this.alimentacionRepository.find({
      where: { id_cli, flag: true },
      order: { hora: 'ASC' },
    });
    return this.conTituloReceta(filas);
  }

  async findOne(id: number) {
    const fila = await this.buscarActiva(id);
    const [ conTitulo ] = await this.conTituloReceta([fila]);
    return conTitulo;
  }

  async update(id: number, updatePacienteAlimentacionDto: UpdatePacienteAlimentacionDto, auditor: ContextoAuditoria) {
    const actual = await this.buscarActiva(id);
    await this.validar(updatePacienteAlimentacionDto);
    try {
      if (Object.keys(updatePacienteAlimentacionDto).length) await this.alimentacionRepository.update(id, updatePacienteAlimentacionDto);
      await this.auditoriaService.registrarUpdate({ ...auditor, tabla: TABLA, id_registro: id }, actual, updatePacienteAlimentacionDto);
      return { ok: true, msg: 'actualizado con exito' };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  /** Borrado lógico */
  async remove(id: number, auditor: ContextoAuditoria) {
    const actual = await this.buscarActiva(id);
    await this.alimentacionRepository.update(id, { flag: false });
    await this.auditoriaService.registrarDelete({ ...auditor, tabla: TABLA, id_registro: id }, actual);
    return { ok: true, msg: 'eliminado con exito' };
  }

  // ─── Ayudantes ───────────────────────────────────────────────────────────────

  private async buscarActiva(id: number) {
    const fila = await this.alimentacionRepository.findOneBy({ id, flag: true });
    if (!fila) throw new NotFoundException(`No existe la comida ${id}`);
    return fila;
  }

  /** El paciente debe ser un cliente activo y la receta debe existir (solo se validan los que vienen) */
  private async validar({ id_cli, id_receta }: { id_cli?: number, id_receta?: number }) {
    if (id_cli !== undefined) {
      const cliente = await this.personaRepository.findOneBy({ id: id_cli, id_tipo: ID_TIPO_CLIENTE, flag: true });
      if (!cliente) throw new BadRequestException('El paciente no existe');
    }
    if (id_receta !== undefined) {
      const receta = await this.recetaRepository.findOneBy({ id: id_receta, flag: true });
      if (!receta) throw new BadRequestException('La receta no existe');
    }
  }

  /** Agrega el título de la receta a cada fila (1 consulta en total) */
  private async conTituloReceta(filas: PacienteAlimentacion[]) {
    const ids = [...new Set(filas.map((f) => f.id_receta!))];
    if (ids.length === 0) return [];
    const recetas = await this.recetaRepository.find({ where: { id: In(ids) }, select: { id: true, titulo: true } });
    const titulos = new Map(recetas.map((r) => [r.id, r.titulo]));
    return filas.map((fila) => ({ ...fila, titulo_receta: titulos.get(fila.id_receta) ?? null }));
  }

  private handleDBExceptions(error: any): never {
    if (error instanceof BadRequestException || error instanceof NotFoundException) throw error;
    this.logger.error(error);
    throw new InternalServerErrorException('No se pudo guardar la alimentación del paciente');
  }
}

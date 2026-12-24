import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ModuloXUser } from 'src/modulo-x-user/entities/modulo-x-user.entity';
import { CreateSeccionXModuloDto } from './dto/create-seccion-x-modulo.dto';
import { UpdateSeccionXModuloDto } from './dto/update-seccion-x-modulo.dto';
import { SeccionXModulo } from './entities/seccion-x-modulo.entity';

/** Sección del módulo con la misma forma que devuelve seccion-x-modulouser (el front las usa igual) */
export type SeccionDelModuloUsuario = {
  id_modulouser: number;
  id_seccion: number;
  seccion: { id: number; subSeccion: string; label: string; url: string; is_seccion_mantenimiento: boolean };
};

@Injectable()
export class SeccionXModuloService {
  constructor(
    @InjectRepository(SeccionXModulo)
    private readonly seccionXModuloRepository: Repository<SeccionXModulo>,
    @InjectRepository(ModuloXUser)
    private readonly moduloXUserRepository: Repository<ModuloXUser>,
  ) {}

  create(createSeccionXModuloDto: CreateSeccionXModuloDto) {
    return this.seccionXModuloRepository.save(this.seccionXModuloRepository.create(createSeccionXModuloDto));
  }

  /** Todas las secciones (no eliminadas), agrupadas por módulo en el orden en que se registraron */
  findAll() {
    return this.seccionXModuloRepository.find({ where: { flag: true }, order: { id_modulo: 'ASC', id: 'ASC' } });
  }

  async findOne(id: number) {
    const seccion = await this.seccionXModuloRepository.findOneBy({ id, flag: true });
    if (!seccion) throw new NotFoundException(`La sección ${id} no existe`);
    return seccion;
  }

  /** Secciones de un módulo (tabla modulo), en el orden en que se registraron */
  findPorModulo(id_modulo: number) {
    return this.seccionXModuloRepository.find({ where: { id_modulo, flag: true }, order: { id: 'ASC' } });
  }

  /**
   * Secciones del módulo de un usuario, por el uid de modulo_x_user. Vacío si el módulo no es del usuario.
   * Se usan cuando el usuario no tiene secciones asignadas en seccion_x_modulouser (ej. módulos personales).
   */
  async findPorUidModuloUsuario(uid_modulo: string, id_user: number): Promise<SeccionDelModuloUsuario[]> {
    const moduloUsuario = await this.moduloXUserRepository.findOne({
      where: { uid: uid_modulo, id_user, flag: true },
      select: { id: true, id_modulo: true },
    });
    if (!moduloUsuario?.id_modulo) return [];
    const secciones = await this.findPorModulo(moduloUsuario.id_modulo);
    return secciones.map((s) => ({
      id_modulouser: moduloUsuario.id!,
      id_seccion: s.id!,
      seccion: { id: s.id!, subSeccion: s.subseccion ?? '', label: s.label!, url: s.url!, is_seccion_mantenimiento: false },
    }));
  }

  async update(id: number, updateSeccionXModuloDto: UpdateSeccionXModuloDto) {
    const seccion = await this.findOne(id);
    return this.seccionXModuloRepository.save({ ...seccion, ...updateSeccionXModuloDto, id });
  }

  /** Eliminación lógica (flag = false) */
  async remove(id: number) {
    await this.findOne(id);
    await this.seccionXModuloRepository.update(id, { flag: false });
    return { msg: `La sección ${id} se eliminó` };
  }
}

import { UserAuditoriaService } from 'src/user-auditoria/user-auditoria.service';
import type { ContextoAuditoria } from 'src/user-auditoria/dto/create-user-auditoria.dto';
import { BadRequestException, ForbiddenException, HttpException, Injectable, InternalServerErrorException, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { DataSource, In, Not, Repository } from 'typeorm';
import { ModuloXUser } from 'src/modulo-x-user/entities/modulo-x-user.entity';
import { SeccionXModulouser } from 'src/seccion-x-modulouser/entities/seccion-x-modulouser.entity';
import { EntidadXUser } from 'src/entidad-x-user/entities/entidad-x-user.entity';
import { LoginUserDto } from './dto/login-user.dto';
import { CambiarPasswordDto } from './dto/cambiar-password.dto';
import { AsignarPasswordDto } from './dto/asignar-password.dto';
import { ActualizarSistemaDto } from './dto/actualizar-sistema.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { JwtService } from '@nestjs/jwt';
import { HashService } from 'src/common/hash.service';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { Terminologia } from 'src/terminologia/entities/terminologia.entity';
import { FullTextSearchService } from 'src/common/FullTextSearchService.service';
import { v4 as uid } from 'uuid';
import { Persona } from 'src/persona/entities/persona.entity';
import { avataresPorPersona } from 'src/persona/avatar-persona';
import { ID_ESTADO_USUARIO_ACTIVO, MENSAJE_USUARIO_INACTIVO } from './estado-usuario';
@Injectable()
export class UserService {
  private readonly logger = new Logger('UserService')

  constructor (
    @InjectRepository(User)
    private readonly userRepository:Repository<User>,

    @InjectRepository(Terminologia)
    private readonly terminologiaRepository:Repository<Terminologia>,

    @InjectRepository(Persona)
    private readonly personaRepository:Repository<Persona>,

    private readonly jwtService:JwtService,

    private readonly hashService:HashService,

    private readonly fullTextSearchService: FullTextSearchService,

    private readonly dataSource: DataSource,
    private readonly auditoriaService: UserAuditoriaService,
  ){}

  // Los usuarios ya registrados toman el nombre de quien los registró (columna nueva)
  async onModuleInit() {
    try {
      await this.userRepository.query(`
        UPDATE u SET u.label_nombres_apellidos_userParent = LTRIM(RTRIM(CONCAT(p.nombres, ' ', p.apellidos)))
        FROM users u
        INNER JOIN users p ON p.id = u.id_userParent
        WHERE u.label_nombres_apellidos_userParent IS NULL
      `);
    } catch (error) {
      this.logger.error('No se pudo completar el creador de los usuarios', error);
    }
  }

  private async getTerminologiaLabels(dto: {
    id_rol?: number;
  }) {
    const ids = [dto.id_rol]
      .filter((id): id is number => id !== undefined && id !== null);

    const labels: Partial<User> = {};
    if (ids.length === 0) return labels;

    const terminologias = await this.terminologiaRepository.findBy({ id: In(ids) });
    const valorPorId = new Map(terminologias.map(t => [t.id, t.valor]));

    if (dto.id_rol !== undefined) labels.label_rol = valorPorId.get(dto.id_rol);

    return labels;
  }

  async create(createUserDto: CreateUserDto, auditor: ContextoAuditoria) {
    const idUserParent = auditor.id_user;
    try {
      const { password, uuid, id, id_userParent, ...datos } = createUserDto;
      // Con colaborador vinculado, sus nombres, apellidos y correos reemplazan a los escritos
      const userData = { ...datos, ...(datos.id_empl ? await this.datosDelColaborador(datos.id_empl) : {}) };

      // El login es por email o usuario: ninguno de los dos puede repetirse (el email es opcional)
      if (userData.email) {
        const existe = await this.userRepository.exists({ where: { email: userData.email, flag: true } });
        if (existe) throw new BadRequestException('Ya existe un usuario con ese email');
      }
      const usuarioTomado = await this.userRepository.exists({ where: { usuario: userData.usuario, flag: true } });
      if (usuarioTomado) throw new BadRequestException('Ese nombre de usuario ya está en uso');

      // Se guarda solo el hash (argon2) de la contraseña enviada
      const passwordHash = await this.hashService.hash(password)
      const labels = await this.getTerminologiaLabels(userData);
      const creador = await this.userRepository.findOne({ where: { id: idUserParent }, select: { id: true, nombres: true, apellidos: true } });
      const user = this.userRepository.create({
        ...userData,
        ...labels,
        id_userParent: idUserParent,
        label_nombres_apellidos_userParent: creador ? `${creador.nombres ?? ''} ${creador.apellidos ?? ''}`.trim() : undefined,
        uuid: uid(),
        password: passwordHash
      });

      await this.userRepository.save(user);

      // La contraseña (ni su hash) nunca vuelve al front ni se audita
      const { password: _password, ...usuarioCreado } = user;
      await this.auditoriaService.registrarCreate({ ...auditor, tabla: 'users', id_registro: user.id }, usuarioCreado);
      return {
        ...usuarioCreado,
        token: this.getJwtToken({uuid: user.uuid})
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(error);
      throw new InternalServerErrorException('No se pudo crear el usuario');
    }
  }

  async login(loginUserDto:LoginUserDto, ip: string){

    const {password, email} = loginUserDto;

    // Con @ se busca por email; si no, por nombre de usuario
    const identificador = email.trim();
    const donde = identificador.includes('@') ? { email: identificador } : { usuario: identificador };
    const user = await this.userRepository.findOne({where: { ...donde, flag: true }, select: {id: true, email: true, password: true, uuid: true, id_estado: true}})
    // Mismo mensaje si no existe el email o si la contraseña no coincide (no se revela cuál falló)
    const credencialesInvalidas = new UnauthorizedException('Credenciales no válidas')
    if (!user) throw credencialesInvalidas

    if (!await this.passwordCoincide(password, user.password)) throw credencialesInvalidas
    // Solo después de validar la contraseña: así no se revela el estado de una cuenta ajena
    if (user.id_estado !== ID_ESTADO_USUARIO_ACTIVO) throw new UnauthorizedException(MENSAJE_USUARIO_INACTIVO)
    // Usuario antiguo con la contraseña sin cifrar: ya que coincide, se guarda cifrada
    if (!this.hashService.esHash(user.password)) {
      await this.userRepository.update(user.id, { password: await this.hashService.hash(password) })
    }
    await this.auditoriaService.registrarLogin({ id_user: user.id, ip, tabla: 'users', id_registro: user.id })

    return {
      email: user.email,
      uuid: user.uuid,
      token: this.getJwtToken({uuid: user.uuid})
    };
  }

  /** Compara con la guardada: hash de argon2, o texto plano en usuarios antiguos */
  private async passwordCoincide(password: string, guardada: string) {
    return this.hashService.esHash(guardada)
      ? await this.hashService.compare(password, guardada)
      : this.hashService.igualesSinCifrar(password, guardada)
  }

  /** Cambia la contraseña del usuario logueado: verifica la actual y guarda el hash de la nueva */
  async cambiarPassword(idUser: number, { password_actual, password_nueva }: CambiarPasswordDto) {
    const user = await this.userRepository.findOne({ where: { id: idUser }, select: { id: true, password: true } })
    if (!user) throw new NotFoundException('Usuario no encontrado')
    if (!await this.passwordCoincide(password_actual, user.password)) {
      throw new BadRequestException('La contraseña actual no es correcta')
    }
    if (password_actual === password_nueva) {
      throw new BadRequestException('La nueva contraseña debe ser distinta a la actual')
    }
    await this.userRepository.update(user.id, { password: await this.hashService.hash(password_nueva) })
    return { ok: true, msg: 'Contraseña actualizada' }
  }

  /**
   * Asigna una contraseña nueva a otro usuario sin pedir la actual.
   * Solo puede quien lo registró (id_userParent) o un super usuario.
   */
  async asignarPassword(idUsuario: number, idAdmin: number, { password_nueva }: AsignarPasswordDto) {
    const [admin, usuario] = await Promise.all([
      this.userRepository.findOne({ where: { id: idAdmin }, select: { id: true, is_super_user: true } }),
      this.userRepository.findOne({ where: { id: idUsuario }, select: { id: true, id_userParent: true } }),
    ])
    if (!usuario) throw new NotFoundException('Usuario no encontrado')
    const puede = !!admin && (admin.is_super_user || usuario.id_userParent === admin.id)
    if (!puede) throw new ForbiddenException('Solo quien registró a este usuario o un super usuario puede cambiar su contraseña')

    await this.userRepository.update(usuario.id, { password: await this.hashService.hash(password_nueva) })
    return { ok: true, msg: 'Contraseña actualizada' }
  }

  private getJwtToken(payload:JwtPayload){
    const token = this.jwtService.sign(payload);
    return token;
  }

  async findAll(paginationDto: PaginationDto) {
    const { show, offset } = paginationDto;
    const [lista, total] = await this.userRepository.findAndCount({
        where: { flag: true },
        take: show,
        skip: offset,
        order: {
          id: 'ASC'
        },
    })
    return {
      lista,
      total
    }
  }

  async findSearch (  q: string,
    paginationDto: PaginationDto
){
  const { offset, show } = paginationDto;

  if (q.trim().length===0) {
    const [lista, total] = await this.userRepository.findAndCount({
          where: { flag: true },
          order: {
            id: 'DESC'
          },
          take: show,
          skip: offset,
        });
    return {
      items: lista,
      total
    }
  }
  const {items, total} =await this.fullTextSearchService.search(
      User,
      [
        'nombres',
        'apellidos',
        'email',
        'usuario',
        'email_corporativo',
        'label_nombres_apellidos_userParent',
        'telefono',
        'label_rol'
      ],
      q,
      {
        take: show,
        skip: offset,
        where: { flag: true }
      }
    );
    return {
      items,
      total
    }
  }

  /** Solo datos para mostrar (nunca la contraseña) */
  async findMe(id: number) {
    const user = await this.userRepository.findOne({
      where: { id },
      select: { id: true, uuid: true, nombres: true, apellidos: true, usuario: true, label_rol: true, is_super_user: true, id_empl: true, id_empresa: true, id_sucursal: true },
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    // Foto del usuario: la de su colaborador (users.id_empl → persona)
    const avatares = await avataresPorPersona(this.personaRepository, [user.id_empl]);
    const { id_empl, ...datos } = user;
    return { ...datos, avatar: avatares.get(id_empl) ?? null };
  }

  /** Colaborador (persona id_tipo 1, activa) vinculado al usuario por users.id_empl; null si no tiene */
  async findMiEmpleado(id: number) {
    const user = await this.userRepository.findOne({ where: { id }, select: { id: true, id_empl: true } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    if (!user.id_empl) return null;
    const empleado = await this.personaRepository.findOne({
      where: { id: user.id_empl, id_tipo: UserService.ID_TIPO_COLABORADOR, flag: true },
      select: { id: true, nombres: true, apellido_paterno: true, apellido_materno: true, numero_documento: true, telefono: true, email_personal: true },
    });
    return empleado ?? null;
  }

  findOne(id: number) {
    return `This action returns a #${id} user`;
  }

  update(id: number, updateUserDto: UpdateUserDto) {
    return `This action updates a #${id} user`;
  }

  /** Id de tipo de persona "colaborador" */
  private static readonly ID_TIPO_COLABORADOR = 1;

  /**
   * Qué puede hacer quien está logueado sobre un usuario: editar (quien lo registró o un super usuario)
   * y marcar super usuario (solo un super usuario, y nunca sobre sí mismo).
   */
  private async permisosSobre(usuario: { id: number, id_userParent: number }, idAdmin: number) {
    const admin = await this.userRepository.findOne({ where: { id: idAdmin }, select: { id: true, is_super_user: true } });
    const puedeEditar = !!admin && (admin.is_super_user || usuario.id_userParent === admin.id);
    const puedeMarcarSuper = puedeEditar && !!admin?.is_super_user && usuario.id !== admin.id;
    return { puedeEditar, puedeMarcarSuper };
  }

  /**
   * Perfil de un usuario (por su uuid): datos de sistema (nunca la contraseña), su colaborador vinculado
   * (persona id_tipo 1, o null) y lo que puede hacer quien lo ve.
   */
  async perfil(uuid: string, idAdmin: number) {
    const usuario = await this.userRepository.findOne({
      where: { uuid, flag: true },
      select: {
        id: true, uuid: true, nombres: true, apellidos: true, usuario: true, email: true, email_corporativo: true,
        telefono: true, id_rol: true, label_rol: true, id_empl: true, id_estado: true, is_super_user: true,
        id_userParent: true, label_nombres_apellidos_userParent: true,
      },
    });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    const [colaborador, permisos] = await Promise.all([
      usuario.id_empl
        ? this.personaRepository.findOne({ where: { id: usuario.id_empl, id_tipo: UserService.ID_TIPO_COLABORADOR, flag: true } })
        : Promise.resolve(null),
      this.permisosSobre(usuario, idAdmin),
    ]);
    return { usuario, colaborador, ...permisos };
  }

  /** Cambia super usuario, rol y colaborador vinculado de un usuario, según los permisos de quien lo hace */
  async actualizarSistema(idUsuario: number, auditor: ContextoAuditoria, dto: ActualizarSistemaDto) {
    const idAdmin = auditor.id_user;
    // Fila completa (sin password: la columna es select false) para la auditoría
    const usuario = await this.userRepository.findOne({ where: { id: idUsuario, flag: true } });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    const { puedeEditar, puedeMarcarSuper } = await this.permisosSobre(usuario, idAdmin);
    if (!puedeEditar) throw new ForbiddenException('Solo quien registró a este usuario o un super usuario puede modificarlo');
    if (dto.is_super_user !== undefined && !puedeMarcarSuper) {
      throw new ForbiddenException('Solo un super usuario puede cambiar si otro usuario es super usuario');
    }
    if (dto.id_estado !== undefined && idUsuario === idAdmin) throw new ForbiddenException('No puedes cambiar tu propio estado');
    // Con colaborador vinculado, sus nombres, apellidos y correos reemplazan a los del usuario
    const datosColaborador = dto.id_empl ? await this.datosDelColaborador(dto.id_empl, idUsuario) : {};
    if (dto.usuario !== undefined) {
      const usuarioTomado = await this.userRepository.exists({ where: { usuario: dto.usuario, flag: true, id: Not(idUsuario) } });
      if (usuarioTomado) throw new BadRequestException('Ese nombre de usuario ya está en uso');
    }

    const labels = dto.id_rol !== undefined ? await this.getTerminologiaLabels({ id_rol: dto.id_rol }) : {};
    if (dto.id_rol !== undefined && !labels.label_rol) throw new BadRequestException('El rol elegido no existe');
    const cambios = { ...dto, ...labels, ...datosColaborador };
    await this.userRepository.update(idUsuario, cambios);
    await this.auditoriaService.registrarUpdate({ ...auditor, tabla: 'users', id_registro: idUsuario }, usuario, cambios);
    return { ok: true, msg: 'Datos de sistema actualizados' };
  }

  /**
   * Nombres, apellidos y correos del colaborador (persona id_tipo 1) para copiarlos al usuario que lo tiene vinculado.
   * El correo personal pasa a ser el email del usuario (con el que también inicia sesión): no puede ser el de otro usuario.
   * idUsuario: el usuario que se edita (no choca consigo mismo).
   */
  private async datosDelColaborador(id_empl: number, idUsuario?: number): Promise<Pick<User, 'nombres' | 'apellidos' | 'email' | 'email_corporativo'>> {
    const colaborador = await this.personaRepository.findOne({ where: { id: id_empl, id_tipo: UserService.ID_TIPO_COLABORADOR, flag: true } });
    if (!colaborador) throw new BadRequestException('El colaborador elegido no existe');
    const email = colaborador.email_personal?.trim() || null;
    if (email) {
      const tomado = await this.userRepository.exists({ where: { email, flag: true, ...(idUsuario ? { id: Not(idUsuario) } : {}) } });
      if (tomado) throw new BadRequestException(`El correo del colaborador (${email}) ya lo usa otro usuario`);
    }
    return {
      nombres: colaborador.nombres?.trim() ?? '',
      apellidos: [colaborador.apellido_paterno, colaborador.apellido_materno].map((a) => a?.trim()).filter(Boolean).join(' '),
      // null: el usuario se queda sin correo si el colaborador no tiene
      email: email as string,
      email_corporativo: (colaborador.email_corporativo?.trim() || null) as string,
    };
  }

  /**
   * Elimina (flag = 0) al usuario junto con sus módulos, las secciones de esos módulos y sus permisos por entidad.
   * Solo puede quien lo registró (id_userParent) o un super usuario; nadie a sí mismo.
   */
  async eliminar(idUsuario: number, auditor: ContextoAuditoria) {
    const idAdmin = auditor.id_user;
    if (idUsuario === idAdmin) throw new ForbiddenException('No puedes eliminarte a ti mismo')
    const [admin, usuario] = await Promise.all([
      this.userRepository.findOne({ where: { id: idAdmin }, select: { id: true, is_super_user: true } }),
      // Fila completa (sin password) para la auditoría
      this.userRepository.findOne({ where: { id: idUsuario, flag: true } }),
    ])
    if (!usuario) throw new NotFoundException('Usuario no encontrado')
    const puede = !!admin && (admin.is_super_user || usuario.id_userParent === admin.id)
    if (!puede) throw new ForbiddenException('Solo quien registró a este usuario o un super usuario puede eliminarlo')

    await this.dataSource.transaction(async (manager) => {
      const modulos = await manager.find(ModuloXUser, { where: { id_user: idUsuario }, select: { id: true } })
      if (modulos.length) {
        await manager.update(SeccionXModulouser, { id_modulouser: In(modulos.map((m) => m.id)) }, { flag: false })
      }
      await manager.update(ModuloXUser, { id_user: idUsuario }, { flag: false })
      await manager.update(EntidadXUser, { id_user: idUsuario }, { flag: false })
      await manager.update(User, { id: idUsuario }, { flag: false })
    })
    await this.auditoriaService.registrarDelete({ ...auditor, tabla: 'users', id_registro: idUsuario }, usuario)
    return { ok: true, msg: 'Usuario eliminado' }
  }
}

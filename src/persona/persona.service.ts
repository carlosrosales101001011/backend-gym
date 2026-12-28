import { BadRequestException, HttpException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { extname } from 'path';
import { v4 as uidv4 } from 'uuid';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Logger, NotFoundException } from '@nestjs/common';
import { Persona } from './entities/persona.entity';
import { Terminologia } from 'src/terminologia/entities/terminologia.entity';
import { Ubigeo } from 'src/ubigeo/entities/ubigeo.entity';
import { In, Not, Repository } from 'typeorm';
import { FullTextSearchService } from 'src/common/FullTextSearchService.service';
import { BlobStorageService } from 'src/blob-storage/blob-storage.service';
import { User } from 'src/user/entities/user.entity';

const AVATAR_CONTAINER = 'avatarpersona';
/** Colaboradores (id_tipo 1): en los buscadores solo salen los activos (id_estado 1) */
const ID_TIPO_COLABORADOR = 1;
const ID_ESTADO_ACTIVO = 1;

@Injectable()
export class PersonaService {
  private readonly logger = new Logger('PersonaService')
  constructor(
    @InjectRepository(Persona)
    private readonly personaRepository:Repository<Persona>,
    @InjectRepository(Terminologia)
    private readonly terminologiaRepository:Repository<Terminologia>,
    @InjectRepository(Ubigeo)
    private readonly ubigeoRepository:Repository<Ubigeo>,
    @InjectRepository(User)
    private readonly userRepository:Repository<User>,
    private readonly fullTextSearchService: FullTextSearchService,
    private readonly blobStorageService: BlobStorageService
  ){
    // Backfill puntual: recalcula los label_* de TODA la data de Persona (no solo
    // el registro creado/editado). Descomentar únicamente cuando se necesite ejecutar.
    // this.obtenerTerminologiaPersonaCarcel();
  }

  // Las personas sin url_avatar_ultimo o sin encuadre (columnas nuevas) los toman de su última imagen vigente en blob_storage
  async onModuleInit() {
    try {
      await this.personaRepository.query(`
        UPDATE p SET
          p.url_avatar_ultimo = COALESCE(p.url_avatar_ultimo, CONCAT('/', b.clasificacion, '/', b.name_image)),
          p.avatar_x_ultimo = b.x,
          p.avatar_y_ultimo = b.y,
          p.avatar_zoom_ultimo = b.zoom
        FROM persona p
        CROSS APPLY (
          SELECT TOP 1 clasificacion, name_image, x, y, zoom
          FROM blob_storage
          WHERE uid_location = p.uid_avatar AND flag = 1
          ORDER BY id DESC
        ) b
        WHERE p.url_avatar_ultimo IS NULL OR p.avatar_x_ultimo IS NULL
      `);
    } catch (error) {
      this.logger.error('No se pudo completar url_avatar_ultimo / encuadre de persona', error);
    }
    // Las personas creadas antes de existir uid_archivos reciben uno (solo las que no tienen)
    try {
      await this.personaRepository.query(`UPDATE persona SET uid_archivos = UPPER(CONVERT(varchar(40), NEWID())) WHERE uid_archivos IS NULL`);
    } catch (error) {
      this.logger.error('No se pudo completar uid_archivos de persona', error);
    }
    // Las personas creadas antes de existir id_subtipo / label_subtipo quedan sin subtipo (0 y '')
    try {
      await this.personaRepository.query(`UPDATE persona SET id_subtipo = ISNULL(id_subtipo, 0), label_subtipo = ISNULL(label_subtipo, '') WHERE id_subtipo IS NULL OR label_subtipo IS NULL`);
    } catch (error) {
      this.logger.error('No se pudo completar id_subtipo / label_subtipo de persona', error);
    }
  }

  // Recorre TODA la tabla Persona y actualiza sus label_* a partir de los id_*
  // que son netamente terminología (NO incluye id_distrito, que proviene de Ubigeo).
  private async obtenerTerminologiaPersonaCarcel() {
    const personas = await this.personaRepository.find();
    if (personas.length === 0) return;

    const ids = personas.flatMap(persona => [
      persona.id_tipo,
      persona.id_estado,
      persona.id_tipo_documento,
      persona.id_genero,
      persona.id_estado_civil,
      persona.id_nacionalidad,
    ]).filter((id): id is number => id !== undefined && id !== null);

    if (ids.length === 0) return;

    const terminologias = await this.terminologiaRepository.findBy({ id: In([...new Set(ids)]) });
    const valorPorId = new Map(terminologias.map(t => [t.id, t.valor]));

    for (const persona of personas) {
      if (persona.id_tipo !== undefined) persona.label_tipo = valorPorId.get(persona.id_tipo);
      if (persona.id_estado !== undefined) persona.label_estado = valorPorId.get(persona.id_estado);
      if (persona.id_tipo_documento !== undefined) persona.label_tipo_documento = valorPorId.get(persona.id_tipo_documento);
      if (persona.id_genero !== undefined) persona.label_genero = valorPorId.get(persona.id_genero);
      if (persona.id_estado_civil !== undefined) persona.label_estado_civil = valorPorId.get(persona.id_estado_civil);
      if (persona.id_nacionalidad !== undefined) persona.label_nacionalidad = valorPorId.get(persona.id_nacionalidad);
    }

    await this.personaRepository.save(personas);
  }

  private async getTerminologiaLabels(dto: {
    id_tipo_documento?: number;
    id_genero?: number;
    id_estado_civil?: number;
    id_subtipo?: number;
  }) {
    const ids = [dto.id_tipo_documento, dto.id_genero, dto.id_estado_civil, dto.id_subtipo]
      .filter((id): id is number => id !== undefined && id !== null);

    const labels: Partial<Persona> = {};
    if (ids.length === 0) return labels;

    const terminologias = await this.terminologiaRepository.findBy({ id: In(ids) });
    const valorPorId = new Map(terminologias.map(t => [t.id, t.valor]));

    if (dto.id_tipo_documento !== undefined) labels.label_tipo_documento = valorPorId.get(dto.id_tipo_documento);
    if (dto.id_genero !== undefined) labels.label_genero = valorPorId.get(dto.id_genero);
    if (dto.id_estado_civil !== undefined) labels.label_estado_civil = valorPorId.get(dto.id_estado_civil);
    // Sin subtipo (0): ''
    if (dto.id_subtipo !== undefined) labels.label_subtipo = valorPorId.get(dto.id_subtipo) ?? '';

    return labels;
  }

  private async getUbigeoLabels(dto: {
    id_distrito?: number;
  }) {
    const labels: Partial<Persona> = {};
    if (dto.id_distrito === undefined || dto.id_distrito === null) return labels;

    const ubigeo = await this.ubigeoRepository.findOneBy({ id: dto.id_distrito });
    labels.label_distrito = ubigeo?.distrito;

    return labels;
  }

  async create(id_tipo: number, createPersonaDto: CreatePersonaDto, id_user: number) {
    try {
      const { id_empresa, id_sucursal } = await this.empresaSucursalDelUsuario(id_user)
      const uid_contactoemergencia = uidv4()
      const uid_comentario = uidv4()
      const uid = uidv4()
      const labels = await this.getTerminologiaLabels(createPersonaDto);
      const ubigeoLabels = await this.getUbigeoLabels(createPersonaDto);
      const persona = this.personaRepository.create({
        ...createPersonaDto,
        ...labels,
        ...ubigeoLabels,
        id_empresa,
        id_sucursal,
        id_tipo: id_tipo,
        uid: uid.toLocaleUpperCase(),
        uid_comentario: uid_comentario.toLocaleUpperCase(),
        uid_contactoEmergencia: uid_contactoemergencia.toLocaleUpperCase(),
        uid_archivos: uidv4().toLocaleUpperCase()
      });
      await this.personaRepository.save(persona);
      // Identificadores de la persona creada: el front los usa para guardar lo relacionado (ej. sus contactos de emergencia)
      return {
        ok: true,
        msg: 'creado con exito',
        id: persona.id,
        uid_comentario: persona.uid_comentario,
        uid_contactoEmergencia: persona.uid_contactoEmergencia,
        uid_archivos: persona.uid_archivos,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error
      console.log({error});
      
      this.handleDBExceptions(error);
    }
  }

  // Imagen vigente del avatar con su encuadre (x, y, zoom) para mostrarla; null si no tiene foto.
  private async avatarActual(uid_avatar?: string) {
    if (!uid_avatar) return null;
    return await this.blobStorageService.findUltimaPorUidLocation(uid_avatar);
  }

  // Quita la foto de la persona: url_avatar y url_avatar_ultimo vacías, sin encuadre, y sus imágenes del blob storage dadas de baja (flag=false).
  async removeAvatar(uid_avatar: string) {
    const persona = await this.personaRepository.findOneBy({ uid_avatar });
    if (!persona) throw new BadRequestException(`Persona con uid_avatar ${uid_avatar} no encontrada`);
    try {
      await this.personaRepository.update(persona.id!, {
        url_avatar: '',
        url_avatar_ultimo: '',
        avatar_x_ultimo: null,
        avatar_y_ultimo: null,
        avatar_zoom_ultimo: null,
      });
      await this.blobStorageService.removeByUidLocation(uid_avatar);
      return { ok: true, msg: 'avatar eliminado con exito', uid_avatar };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  async uploadAvatar(uid_avatar: string, file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No se recibió ninguna imagen');

    const persona = await this.personaRepository.findOneBy({ uid_avatar });
    if (!persona) throw new BadRequestException(`Persona con uid_avatar ${uid_avatar} no encontrada`);

    try {
      // se registra la imagen en el blob storage, vinculada al uid_avatar de la persona
      const { data: blobStorage } = await this.blobStorageService.create(
        {
          uid_location: uid_avatar,
          uid: uidv4().toLocaleUpperCase(),
          extension: extname(file.originalname),
          size: `${file.size}`,
        },
        AVATAR_CONTAINER,
        file
      );

      // se actualizan url_avatar, url_avatar_ultimo y el encuadre con la nueva imagen (la última del blob storage)
      const url_avatar = `/${blobStorage!.clasificacion}/${blobStorage!.name_image}`;
      await this.personaRepository.update(persona.id!, {
        url_avatar,
        url_avatar_ultimo: url_avatar,
        avatar_x_ultimo: blobStorage!.x ?? 0,
        avatar_y_ultimo: blobStorage!.y ?? 0,
        avatar_zoom_ultimo: blobStorage!.zoom ?? 1,
      });

      return {
        ok: true,
        msg: 'avatar actualizado con exito',
        uid_avatar,
        url_avatar,
        // id del registro de la imagen: sirve para guardarle el encuadre (PATCH /blob-storage/id/:id)
        id_blob: blobStorage!.id
      };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  async findAll(id_tipo: number, paginationDto: PaginationDto) {
    const { show, offset } = paginationDto;
    const CAMPOS_BUSCABLES = ["nombre", "apellido", "apodo"];
      const [ lista, total ] = await this.personaRepository.findAndCount({
            take: show,
            skip: offset,
            where: {
              flag: true,
              id_tipo: id_tipo,
            },
            order: {
              id: 'DESC'
            }
          });
      return {
        lista,
        total
      }
  }

    async findSearch (  q: string,
      paginationDto: PaginationDto,
      id_tipo: number
  ){
    const { offset, show } = paginationDto;

    if (q.trim().length===0) {
      const {lista, total} = await this.findAll(id_tipo, paginationDto);
      return {
        items: lista,
        total
      }
    }
    const {items, total} =await this.fullTextSearchService.search(
        Persona,
        [
          'person_code',
          'nombres',
          'apodo',
          'apellido_paterno',
          'apellido_materno',
          'numero_documento',
          'label_tipo_documento',
          'telefono',
          'email_personal',
          'email_corporativo',
          'direccion'
        ],
        q,
        {
          take: show,
          skip: offset
        }
      );
      return {
        items,
        total
      }
    }

    async findSearchBox(
      q: string,
      id_tipo: number
    ){
      const SEARCH_BOX_LIMIT = 20;
      // Colaboradores: solo los activos
      const filtro = {
        flag: true,
        id_tipo,
        ...(Number(id_tipo) === ID_TIPO_COLABORADOR ? { id_estado: ID_ESTADO_ACTIVO } : {}),
      };

      if (!q || q.trim().length === 0) {
        const [items, total] = await this.personaRepository.findAndCount({
          where: filtro,
          take: SEARCH_BOX_LIMIT,
          order: { id: 'DESC' },
        });
        return {
          items,
          total
        }
      }

      const { items, total } = await this.fullTextSearchService.search(
        Persona,
        [
          'nombres',
          'apellido_paterno',
          'apellido_materno',
          'telefono',
          'email_personal',
          'numero_documento'
        ],
        q,
        {
          take: SEARCH_BOX_LIMIT,
          skip: 0,
          where: filtro
        }
      );
      return {
        items,
        total
      }
    }

    // Buscador de clientes y colaboradores juntos (id_tipo 2 y 1): mismos campos que findSearchBox.
    // Los colaboradores solo si están activos.
    async findSearchBoxTodos(q: string) {
      const SEARCH_BOX_LIMIT = 20;
      const ID_TIPO_CLIENTE = 2;
      const TIPOS = [ID_TIPO_COLABORADOR, ID_TIPO_CLIENTE];
      if (!q || q.trim().length === 0) {
        const [items, total] = await this.personaRepository.findAndCount({
          where: [
            { flag: true, id_tipo: ID_TIPO_CLIENTE },
            { flag: true, id_tipo: ID_TIPO_COLABORADOR, id_estado: ID_ESTADO_ACTIVO },
          ],
          take: SEARCH_BOX_LIMIT,
          order: { id: 'DESC' },
        });
        return { items, total };
      }
      return await this.fullTextSearchService.search(
        Persona,
        ['nombres', 'apellido_paterno', 'apellido_materno', 'telefono', 'email_personal', 'numero_documento'],
        q,
        {
          take: SEARCH_BOX_LIMIT,
          skip: 0,
          where: { flag: true, id_tipo: TIPOS },
          condicionSql: `a.[id_tipo] <> ${ID_TIPO_COLABORADOR} OR a.[id_estado] = ${ID_ESTADO_ACTIVO}`,
        }
      );
    }

    async COMBO_findAllxIdsTipo(arrayIdTipo: number[], paginationDto: PaginationDto) {
      const { show: limit, offset: page, q } = paginationDto;
      const query = this.personaRepository
        .createQueryBuilder('p')
        .select(['p.id', 'p.nombres', 'p.apodo']) // solo las columnas que el combo necesita
        .where('p.flag = :flag', { flag: true })
        .andWhere('p.id_tipo IN (:...tipos)', { tipos: arrayIdTipo });

      if (q) {
        query.andWhere('p.nombres ILIKE :q OR p.apodo ILIKE :q', { q: `%${q}%` });
      }

      const [lista, total] = await query
        .orderBy('p.id', 'ASC')
        .skip((((page||2) - 1) * (limit||1))||1)
        .take(limit)
        .getManyAndCount();

      return { lista, total };
    }

  async findOne(id_tipo: number, id: number) {
    try {
      const persona = await this.personaRepository.findOneBy({ id, id_tipo });
      if (!persona) {
        throw new BadRequestException(`Persona with id ${id} and id_tipo ${id_tipo} not found`);
      }
      // uid_comentario y uid_contactoEmergencia sí se devuelven: el perfil los usa para sus comentarios y contactos de emergencia
      const {
        uid,
        ...dto
      } = persona;

      return { ...dto, avatar: await this.avatarActual(persona.uid_avatar) };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  /**
   * ¿Ya hay una persona de este tipo con ese tipo y número de documento? (ej. al agregar un cliente)
   * excluirId: al editar, la propia persona no cuenta como repetida.
   */
  async existeDocumento(id_tipo: number, id_tipo_documento: number, numero_documento: string, excluirId?: number) {
    const numero = (numero_documento ?? '').trim();
    if (!numero || !id_tipo_documento) return { existe: false, persona: null };
    const persona = await this.personaRepository.findOne({
      where: {
        id_tipo,
        id_tipo_documento,
        numero_documento: numero,
        flag: true,
        ...(excluirId ? { id: Not(excluirId) } : {}),
      },
      select: { id: true, uid: true, nombres: true, apellido_paterno: true, apellido_materno: true },
    });
    return { existe: !!persona, persona: persona ?? null };
  }

  async findUid(id_tipo: number, id: number) {
    const persona = await this.personaRepository.findOne({ where: { id, id_tipo }, select: { id: true, uid: true } });
    if (!persona) throw new NotFoundException('Persona no encontrada');
    return { uid: persona.uid };
  }

  async findOneByUid(id_tipo: number, uuid: string) {
    try {
      const persona = await this.personaRepository.findOne({ where: {uid: uuid, id_tipo}});
      if (!persona) {
        throw new BadRequestException(`Persona with id ${uuid} and id_tipo ${id_tipo} not found`);
      }
      // uid_comentario y uid_contactoEmergencia sí se devuelven: el perfil los usa para sus comentarios y contactos de emergencia
      const {
        uid,
        ...dto
      } = persona;

      // Personas antiguas: tienen id_tipo_documento pero el label vacío; se busca sin tocar la base
      const label_tipo_documento = persona.label_tipo_documento
        || (await this.getTerminologiaLabels({ id_tipo_documento: persona.id_tipo_documento })).label_tipo_documento;

      return { ...dto, label_tipo_documento, avatar: await this.avatarActual(persona.uid_avatar) };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  async update(id_tipo: number, id: number, updatePersonaDto: UpdatePersonaDto) {
    try {
      const labels = await this.getTerminologiaLabels(updatePersonaDto);
      const ubigeoLabels = await this.getUbigeoLabels(updatePersonaDto);
      const persona = await this.personaRepository.preload({
        id,
        ...updatePersonaDto,
        ...labels,
        ...ubigeoLabels
      })
      if(!persona) throw new NotFoundException(`Persona with id: ${id} and id_tipo ${id_tipo} not found`)
      const datosUsuario = persona.id_tipo === ID_TIPO_COLABORADOR ? await this.datosParaUsuarios(persona) : null
      await this.personaRepository.save(persona)
      // Los usuarios vinculados a este colaborador llevan sus nombres, apellidos y correos
      if (datosUsuario) await this.userRepository.update({ id_empl: persona.id, flag: true }, datosUsuario)
      return persona;
    } catch (error) {
      if (error instanceof HttpException) throw error
      console.log({error});
      
      this.handleDBExceptions(error)
    }
  }
  


  async remove(id_tipo: number, id: number) {
    await this.update(id_tipo, id, {flag: false})
    return {
      msg: `La persona con id ${id} y id_tipo ${id_tipo}, se eliminó`
    };
  }
  /**
   * Nombres, apellidos y correos del colaborador para sus usuarios vinculados (users.id_empl).
   * Su correo personal es el email de esos usuarios (con el que inician sesión): no puede ser el de otro usuario.
   */
  private async datosParaUsuarios(colaborador: Persona): Promise<Pick<User, 'nombres' | 'apellidos' | 'email' | 'email_corporativo'>> {
    const email = colaborador.email_personal?.trim() || null
    if (email) {
      const tomado = await this.userRepository.exists({ where: { email, flag: true, id_empl: Not(colaborador.id!) } })
      if (tomado) throw new BadRequestException(`El correo ${email} ya lo usa otro usuario del sistema`)
    }
    return {
      nombres: colaborador.nombres?.trim() ?? '',
      apellidos: [colaborador.apellido_paterno, colaborador.apellido_materno].map((a) => a?.trim()).filter(Boolean).join(' '),
      // null: el usuario se queda sin correo si el colaborador no tiene
      email: email as string,
      email_corporativo: (colaborador.email_corporativo?.trim() || null) as string,
    }
  }

  /** Empresa y sucursal del usuario logueado: sin alguna de las dos no se puede registrar a la persona */
  private async empresaSucursalDelUsuario(id_user: number): Promise<{ id_empresa: number; id_sucursal: number }> {
    const user = await this.userRepository.findOne({ where: { id: id_user }, select: { id: true, id_empresa: true, id_sucursal: true } })
    if (!user?.id_empresa || !user.id_sucursal)
      throw new BadRequestException('Ocurrió un error, vuelve a intentarlo más tarde o llama a soporte')
    return { id_empresa: user.id_empresa, id_sucursal: user.id_sucursal }
  }

  private handleDBExceptions(error:any){
    if(error.code === '23505')
      throw new BadRequestException(error.detail);
    this.logger.error(error);
    throw new InternalServerErrorException('Ayuda!')
  } 
}

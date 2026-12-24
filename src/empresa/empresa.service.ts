import { BadRequestException, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { v4 as uidv4 } from 'uuid';
import { CreateEmpresaDto } from './dto/create-empresa.dto';
import { UpdateEmpresaDto } from './dto/update-empresa.dto';
import { Empresa } from './entities/empresa.entity';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { FullTextSearchService } from 'src/common/FullTextSearchService.service';

@Injectable()
export class EmpresaService {
  private readonly logger = new Logger('EmpresaService')
      constructor(
        @InjectRepository(Empresa)
        private readonly empresaRepository: Repository<Empresa>,
        private readonly fullTextSearchService: FullTextSearchService
      ){}

  async create(createEmpresaDto: CreateEmpresaDto) {
    try {
      const empresa = this.empresaRepository.create({
        ...createEmpresaDto,
        uidimagen_avatar: uidv4()
      })
      await this.empresaRepository.save(empresa)
      return {
        ok: true,
        msg: 'creado con exito'
      };
    }catch (error) {
      this.handleDBExceptions(error);
    }
  }

  async findAll(paginationDto: PaginationDto) {
    const { show, offset } = paginationDto;
    // Las empresas creadas antes de existir uidimagen_avatar lo reciben al primer uso
    const sinUid = await this.empresaRepository.find({ where: { flag: true, uidimagen_avatar: IsNull() }, select: { id: true } });
    for (const { id } of sinUid) await this.empresaRepository.update(id!, { uidimagen_avatar: uidv4() });
    const [ lista, total ] = await this.empresaRepository.findAndCount({
      take: show,
      skip: offset,
      where: {
        flag: true,
      },
      order: {
        id: 'ASC'
      }
    });

      return {
        lista,
        total
      }
  }

  async findOne(id: number) {
    const empresa = await this.empresaRepository.findOne({where: {id, flag: true}});
    // Las empresas creadas antes de existir uidimagen_avatar lo reciben al primer uso
    if (empresa && !empresa.uidimagen_avatar) {
      empresa.uidimagen_avatar = uidv4();
      await this.empresaRepository.update(id, { uidimagen_avatar: empresa.uidimagen_avatar });
    }
    return empresa;
  }

  async update(id: number, updateEmpresaDto: UpdateEmpresaDto) {
    const empresa = await this.empresaRepository.preload({
      id,
      ...updateEmpresaDto
    });
    if (!empresa) throw new BadRequestException(`Empresa with id ${id} not found`);
    try {
      await this.empresaRepository.save(empresa);
      return {
        ok: true,
        msg: 'actualizado con exito'
      };
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  remove(id: number) {
    return this.empresaRepository.update(id, {flag: false});
  }

    async findSearch (  q: string,
      paginationDto: PaginationDto
  ){
    const { offset, show } = paginationDto;

    if (q.trim().length===0) {
      const { lista, total } = await this.findAll(paginationDto);
      return {
        items: lista,
        total
      }
    }
    const {items, total} =await this.fullTextSearchService.search(
        Empresa,
        [
          'razon_social',
          'nombre_comercial',
          'ruc',
          'direccion_fiscal'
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
      private handleDBExceptions(error:any){
        if(error.code === '23505')
          throw new BadRequestException(error.detail);
        this.logger.error(error);
        throw new InternalServerErrorException('Ayuda!')
      }
}

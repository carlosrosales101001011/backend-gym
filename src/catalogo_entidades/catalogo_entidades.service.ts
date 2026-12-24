import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CatalogoEntidade } from './entities/catalogo_entidade.entity';
import { CreateCatalogoEntidadeDto } from './dto/create-catalogo_entidade.dto';
import { UpdateCatalogoEntidadeDto } from './dto/update-catalogo_entidade.dto';

@Injectable()
export class CatalogoEntidadesService {
  constructor(
    @InjectRepository(CatalogoEntidade)
    private readonly catalogoEntidadeRepository: Repository<CatalogoEntidade>,
  ){}

  create(createCatalogoEntidadeDto: CreateCatalogoEntidadeDto) {
    return 'This action adds a new catalogoEntidade';
  }

  /** Todo el catálogo, ordenado por categoría y propiedad */
  async findAll() {
    return await this.catalogoEntidadeRepository.find({ order: { categoria: 'ASC', propiedad: 'ASC' } });
  }

  findOne(id: number) {
    return `This action returns a #${id} catalogoEntidade`;
  }

  update(id: number, updateCatalogoEntidadeDto: UpdateCatalogoEntidadeDto) {
    return `This action updates a #${id} catalogoEntidade`;
  }

  remove(id: number) {
    return `This action removes a #${id} catalogoEntidade`;
  }
}

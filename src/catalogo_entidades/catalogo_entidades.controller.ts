import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { CatalogoEntidadesService } from './catalogo_entidades.service';
import { CreateCatalogoEntidadeDto } from './dto/create-catalogo_entidade.dto';
import { UpdateCatalogoEntidadeDto } from './dto/update-catalogo_entidade.dto';

@Controller('catalogo-entidades')
export class CatalogoEntidadesController {
  constructor(private readonly catalogoEntidadesService: CatalogoEntidadesService) {}

  @Post()
  create(@Body() createCatalogoEntidadeDto: CreateCatalogoEntidadeDto) {
    return this.catalogoEntidadesService.create(createCatalogoEntidadeDto);
  }

  @Get()
  findAll() {
    return this.catalogoEntidadesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.catalogoEntidadesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateCatalogoEntidadeDto: UpdateCatalogoEntidadeDto) {
    return this.catalogoEntidadesService.update(+id, updateCatalogoEntidadeDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.catalogoEntidadesService.remove(+id);
  }
}

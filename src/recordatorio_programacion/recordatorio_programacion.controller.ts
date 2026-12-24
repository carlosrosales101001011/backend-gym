import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { RecordatorioProgramacionService } from './recordatorio_programacion.service';
import { CreateRecordatorioProgramacionDto } from './dto/create-recordatorio_programacion.dto';
import { UpdateRecordatorioProgramacionDto } from './dto/update-recordatorio_programacion.dto';

@Controller('recordatorio-programacion')
export class RecordatorioProgramacionController {
  constructor(private readonly recordatorioProgramacionService: RecordatorioProgramacionService) {}

  @Post()
  create(@Body() createRecordatorioProgramacionDto: CreateRecordatorioProgramacionDto) {
    return this.recordatorioProgramacionService.create(createRecordatorioProgramacionDto);
  }

  @Get()
  findAll() {
    return this.recordatorioProgramacionService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.recordatorioProgramacionService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateRecordatorioProgramacionDto: UpdateRecordatorioProgramacionDto) {
    return this.recordatorioProgramacionService.update(+id, updateRecordatorioProgramacionDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.recordatorioProgramacionService.remove(+id);
  }
}

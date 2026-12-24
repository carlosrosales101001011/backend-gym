import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { RecordatorioHistorialService } from './recordatorio_historial.service';
import { CreateRecordatorioHistorialDto } from './dto/create-recordatorio_historial.dto';
import { UpdateRecordatorioHistorialDto } from './dto/update-recordatorio_historial.dto';

@Controller('recordatorio-historial')
export class RecordatorioHistorialController {
  constructor(private readonly recordatorioHistorialService: RecordatorioHistorialService) {}

  @Post()
  create(@Body() createRecordatorioHistorialDto: CreateRecordatorioHistorialDto) {
    return this.recordatorioHistorialService.create(createRecordatorioHistorialDto);
  }

  @Get()
  findAll() {
    return this.recordatorioHistorialService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.recordatorioHistorialService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateRecordatorioHistorialDto: UpdateRecordatorioHistorialDto) {
    return this.recordatorioHistorialService.update(+id, updateRecordatorioHistorialDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.recordatorioHistorialService.remove(+id);
  }
}

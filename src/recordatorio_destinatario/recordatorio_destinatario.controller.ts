import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { RecordatorioDestinatarioService } from './recordatorio_destinatario.service';
import { CreateRecordatorioDestinatarioDto } from './dto/create-recordatorio_destinatario.dto';
import { UpdateRecordatorioDestinatarioDto } from './dto/update-recordatorio_destinatario.dto';

@Controller('recordatorio-destinatario')
export class RecordatorioDestinatarioController {
  constructor(private readonly recordatorioDestinatarioService: RecordatorioDestinatarioService) {}

  @Post()
  create(@Body() createRecordatorioDestinatarioDto: CreateRecordatorioDestinatarioDto) {
    return this.recordatorioDestinatarioService.create(createRecordatorioDestinatarioDto);
  }

  @Get()
  findAll() {
    return this.recordatorioDestinatarioService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.recordatorioDestinatarioService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateRecordatorioDestinatarioDto: UpdateRecordatorioDestinatarioDto) {
    return this.recordatorioDestinatarioService.update(+id, updateRecordatorioDestinatarioDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.recordatorioDestinatarioService.remove(+id);
  }
}

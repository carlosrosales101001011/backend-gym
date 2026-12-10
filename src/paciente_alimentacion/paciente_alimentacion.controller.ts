import { Auditor } from 'src/user-auditoria/decorator/auditor.decorator';
import type { ContextoAuditoria } from 'src/user-auditoria/dto/create-user-auditoria.dto';
import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, UseGuards } from '@nestjs/common';
import { PacienteAlimentacionService } from './paciente_alimentacion.service';
import { CreatePacienteAlimentacionDto } from './dto/create-paciente_alimentacion.dto';
import { UpdatePacienteAlimentacionDto } from './dto/update-paciente_alimentacion.dto';
import { JwtAuthGuard } from 'src/user/guard/jwt-auth.guard';

/** Todas las rutas piden sesión iniciada */
@UseGuards(JwtAuthGuard)
@Controller('paciente-alimentacion')
export class PacienteAlimentacionController {
  constructor(private readonly pacienteAlimentacionService: PacienteAlimentacionService) {}

  @Post()
  create(@Body() createPacienteAlimentacionDto: CreatePacienteAlimentacionDto, @Auditor() auditor: ContextoAuditoria) {
    return this.pacienteAlimentacionService.create(createPacienteAlimentacionDto, auditor);
  }

  /** Comidas del paciente ordenadas por hora */
  @Get('/cliente/:id_cli')
  findByCliente(@Param('id_cli', ParseIntPipe) id_cli: number) {
    return this.pacienteAlimentacionService.findByCliente(id_cli);
  }

  @Get('/id/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.pacienteAlimentacionService.findOne(id);
  }

  @Patch('/id/:id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updatePacienteAlimentacionDto: UpdatePacienteAlimentacionDto, @Auditor() auditor: ContextoAuditoria) {
    return this.pacienteAlimentacionService.update(id, updatePacienteAlimentacionDto, auditor);
  }

  @Delete('/id/:id')
  remove(@Param('id', ParseIntPipe) id: number, @Auditor() auditor: ContextoAuditoria) {
    return this.pacienteAlimentacionService.remove(id, auditor);
  }
}

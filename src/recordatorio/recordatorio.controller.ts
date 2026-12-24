import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/user/guard/jwt-auth.guard';
import { GetUser } from 'src/user/decorator/get-user.decorator';
import { RecordatorioService } from './recordatorio.service';
import { CrearMiRecordatorioDto } from './dto/crear-mi-recordatorio.dto';

@Controller('recordatorio')
@UseGuards(JwtAuthGuard)
export class RecordatorioController {
  constructor(private readonly recordatorioService: RecordatorioService) {}

  /** Crea un recordatorio para el usuario logueado (con su primer aviso) */
  @Post('mios')
  crearMio(@Body() dto: CrearMiRecordatorioDto, @GetUser('id') id_user: number) {
    return this.recordatorioService.crearMio(dto, id_user);
  }

  /** Recordatorios del usuario logueado (donde es destinatario) */
  @Get('mios')
  findMios(@GetUser('id') id_user: number) {
    return this.recordatorioService.findMios(id_user);
  }
}

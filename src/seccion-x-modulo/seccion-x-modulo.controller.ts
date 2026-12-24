import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/user/guard/jwt-auth.guard';
import { GetUser } from 'src/user/decorator/get-user.decorator';
import { SeccionXModuloService } from './seccion-x-modulo.service';
import { CreateSeccionXModuloDto } from './dto/create-seccion-x-modulo.dto';
import { UpdateSeccionXModuloDto } from './dto/update-seccion-x-modulo.dto';

@Controller('seccion-x-modulo')
@UseGuards(JwtAuthGuard)
export class SeccionXModuloController {
  constructor(private readonly seccionXModuloService: SeccionXModuloService) {}

  @Post()
  create(@Body() createSeccionXModuloDto: CreateSeccionXModuloDto) {
    return this.seccionXModuloService.create(createSeccionXModuloDto);
  }

  @Get()
  findAll() {
    return this.seccionXModuloService.findAll();
  }

  /** Secciones del módulo del usuario del token, por el uid de modulo_x_user (vacío si el módulo no es suyo) */
  @Get('user/modulo/uid/:uid_modulo')
  findPorUidModuloUsuario(@Param('uid_modulo') uid_modulo: string, @GetUser('id') id_user: number) {
    return this.seccionXModuloService.findPorUidModuloUsuario(uid_modulo, id_user);
  }

  /** Secciones de un módulo (id de la tabla modulo) */
  @Get('modulo/:id_modulo')
  findPorModulo(@Param('id_modulo', ParseIntPipe) id_modulo: number) {
    return this.seccionXModuloService.findPorModulo(id_modulo);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.seccionXModuloService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateSeccionXModuloDto: UpdateSeccionXModuloDto) {
    return this.seccionXModuloService.update(id, updateSeccionXModuloDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.seccionXModuloService.remove(id);
  }
}

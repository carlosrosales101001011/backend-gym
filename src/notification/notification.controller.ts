import { Controller, Get, Post, Put, Body, Patch, Param, Delete, ParseIntPipe, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/user/guard/jwt-auth.guard';
import { GetUser } from 'src/user/decorator/get-user.decorator';
import { NotificationService } from './notification.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { GuardarDestinatariosDto } from './dto/guardar-destinatarios.dto';
import { LeerNotificacionesDto } from './dto/leer-notificaciones.dto';
import { NotificationMiasService } from './notification-mias.service';

/** Siempre sobre la empresa del usuario logueado */
@UseGuards(JwtAuthGuard)
@Controller('notification')
export class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly notificationMiasService: NotificationMiasService,
  ) {}

  /** Las que le llegaron al usuario logueado (campanita del Topbar) */
  @Get('/mias')
  misNotificaciones(@GetUser('id') idUser: number) {
    return this.notificationMiasService.misNotificaciones(idUser);
  }

  /** Marca como leídas las del usuario logueado (sin ids_destinatario: todas) */
  @Patch('/mias/leer')
  leer(@Body() leerNotificacionesDto: LeerNotificacionesDto, @GetUser('id') idUser: number) {
    return this.notificationMiasService.leer(leerNotificacionesDto, idUser);
  }

  @Post()
  create(@Body() createNotificationDto: CreateNotificationDto, @GetUser('id') idUser: number) {
    return this.notificationService.create(createNotificationDto, idUser);
  }

  @Get()
  findAll(@GetUser('id') idUser: number) {
    return this.notificationService.findAll(idUser);
  }

  /** Usuarios que se pueden elegir como destinatarios (activos de la empresa) */
  @Get('/usuarios-destinatarios')
  usuariosDestinatarios(@GetUser('id') idUser: number) {
    return this.notificationService.usuariosDestinatarios(idUser);
  }

  /** Ids de los usuarios que reciben la notificación */
  @Get('/id/:id/destinatarios')
  findDestinatarios(@Param('id', ParseIntPipe) id: number, @GetUser('id') idUser: number) {
    return this.notificationService.findDestinatarios(id, idUser);
  }

  /** Reemplaza los destinatarios por ids_user */
  @Put('/id/:id/destinatarios')
  guardarDestinatarios(@Param('id', ParseIntPipe) id: number, @Body() guardarDestinatariosDto: GuardarDestinatariosDto, @GetUser('id') idUser: number) {
    return this.notificationService.guardarDestinatarios(id, guardarDestinatariosDto, idUser);
  }

  @Get('/id/:id')
  findOne(@Param('id', ParseIntPipe) id: number, @GetUser('id') idUser: number) {
    return this.notificationService.findOne(id, idUser);
  }

  @Patch('/id/:id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateNotificationDto: UpdateNotificationDto, @GetUser('id') idUser: number) {
    return this.notificationService.update(id, updateNotificationDto, idUser);
  }

  @Delete('/id/:id')
  remove(@Param('id', ParseIntPipe) id: number, @GetUser('id') idUser: number) {
    return this.notificationService.remove(id, idUser);
  }
}

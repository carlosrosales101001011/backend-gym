import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/user/guard/jwt-auth.guard';
import { GetUser } from 'src/user/decorator/get-user.decorator';
import { NotificationReglaService } from './notification-regla.service';
import { CreateNotificationReglaDto } from './dto/create-notification-regla.dto';
import { UpdateNotificationReglaDto } from './dto/update-notification-regla.dto';

/** Siempre sobre la empresa del usuario logueado */
@UseGuards(JwtAuthGuard)
@Controller('notification-regla')
export class NotificationReglaController {
  constructor(private readonly notificationReglaService: NotificationReglaService) {}

  @Post()
  create(@Body() createNotificationReglaDto: CreateNotificationReglaDto, @GetUser('id') idUser: number) {
    return this.notificationReglaService.create(createNotificationReglaDto, idUser);
  }

  @Get('/tipo/:id_tipo')
  findByTipo(@Param('id_tipo', ParseIntPipe) idTipo: number, @GetUser('id') idUser: number) {
    return this.notificationReglaService.findByTipo(idTipo, idUser);
  }

  @Patch('/id/:id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateNotificationReglaDto: UpdateNotificationReglaDto, @GetUser('id') idUser: number) {
    return this.notificationReglaService.update(id, updateNotificationReglaDto, idUser);
  }

  @Delete('/id/:id')
  remove(@Param('id', ParseIntPipe) id: number, @GetUser('id') idUser: number) {
    return this.notificationReglaService.remove(id, idUser);
  }
}

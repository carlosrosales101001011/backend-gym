import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { NotificationTipoService } from './notification-tipo.service';
import { CreateNotificationTipoDto } from './dto/create-notification-tipo.dto';
import { UpdateNotificationTipoDto } from './dto/update-notification-tipo.dto';

@Controller('notification-tipo')
export class NotificationTipoController {
  constructor(private readonly notificationTipoService: NotificationTipoService) {}

  @Post()
  create(@Body() createNotificationTipoDto: CreateNotificationTipoDto) {
    return this.notificationTipoService.create(createNotificationTipoDto);
  }

  @Get()
  findAll() {
    return this.notificationTipoService.findAll();
  }

  @Get('/id/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.notificationTipoService.findOne(id);
  }

  @Patch('/id/:id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateNotificationTipoDto: UpdateNotificationTipoDto) {
    return this.notificationTipoService.update(id, updateNotificationTipoDto);
  }

  @Delete('/id/:id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.notificationTipoService.remove(id);
  }
}

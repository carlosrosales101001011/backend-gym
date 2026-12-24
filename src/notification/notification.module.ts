import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationTipo } from './entities/notification-tipo.entity';
import { NotificationRegla } from './entities/notification-regla.entity';
import { Notification } from './entities/notification.entity';
import { NotificationPreferencia } from './entities/notification-preferencia.entity';
import { NotificationDestinatario } from './entities/notification-destinatario.entity';
import { NotificationEnvio } from './entities/notification-envio.entity';
import { NotificationTipoController } from './notification-tipo.controller';
import { NotificationTipoService } from './notification-tipo.service';
import { NotificationReglaController } from './notification-regla.controller';
import { NotificationReglaService } from './notification-regla.service';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { NotificationEnvioCron } from './notification-envio.cron';
import { NotificationMiasService } from './notification-mias.service';
import { User } from 'src/user/entities/user.entity';
import { EmpresaSucursal } from 'src/empresa-sucursal/entities/empresa-sucursal.entity';
import { Persona } from 'src/persona/entities/persona.entity';
import { UserModule } from 'src/user/user.module';
import { NotificationGateway } from './notification.gateway';

/** Tablas de notificaciones; con endpoints: notification (/notification), notification_tipo (/notification-tipo) y notification_regla (/notification-regla) */
@Module({
  controllers: [NotificationController, NotificationTipoController, NotificationReglaController],
  // NotificationEnvioCron: cada minuto pasa los destinatarios a notification_envio
  // NotificationGateway: socket /notificaciones (campanita en vivo)
  providers: [NotificationService, NotificationTipoService, NotificationReglaService, NotificationEnvioCron, NotificationMiasService, NotificationGateway],
  // UserModule: JwtService y JwtStrategy para validar el token del socket
  imports: [UserModule, TypeOrmModule.forFeature([
    NotificationTipo,
    NotificationRegla,
    Notification,
    NotificationPreferencia,
    NotificationDestinatario,
    NotificationEnvio,
    User,
    EmpresaSucursal,
    Persona,
  ])],
  // NotificationEnvioCron: otros módulos (ej. recordatorios) lo disparan al crear notificaciones
  exports: [TypeOrmModule, NotificationEnvioCron],
})
export class NotificationModule {}

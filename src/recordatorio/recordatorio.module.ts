import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from 'src/user/user.module';
import { NotificationModule } from 'src/notification/notification.module';
import { User } from 'src/user/entities/user.entity';
import { Terminologia } from 'src/terminologia/entities/terminologia.entity';
import { RecordatorioDestinatario } from 'src/recordatorio_destinatario/entities/recordatorio_destinatario.entity';
import { RecordatorioProgramacion } from 'src/recordatorio_programacion/entities/recordatorio_programacion.entity';
import { RecordatorioHistorial } from 'src/recordatorio_historial/entities/recordatorio_historial.entity';
import { RecordatorioService } from './recordatorio.service';
import { RecordatorioController } from './recordatorio.controller';
import { Recordatorio } from './entities/recordatorio.entity';
import { RecordatorioAvisoCron } from './recordatorio-aviso.cron';
import { CumpleanosAvisoCron } from './cumpleanos-aviso.cron';
import { Notification } from 'src/notification/entities/notification.entity';
import { NotificationTipo } from 'src/notification/entities/notification-tipo.entity';
import { NotificationDestinatario } from 'src/notification/entities/notification-destinatario.entity';

@Module({
  controllers: [RecordatorioController],
  // RecordatorioAvisoCron: cada minuto convierte en notificación los avisos que llegaron a su fecha
  // CumpleanosAvisoCron: desde las 08:00, una vez por día, avisa los cumpleaños de mañana y de hoy de cada sucursal
  providers: [RecordatorioService, RecordatorioAvisoCron, CumpleanosAvisoCron],
  imports: [
    UserModule,
    // NotificationEnvioCron: entregar en el acto las notificaciones de los avisos
    NotificationModule,
    TypeOrmModule.forFeature([Recordatorio, RecordatorioDestinatario, RecordatorioProgramacion, RecordatorioHistorial, User, Terminologia, Notification, NotificationTipo, NotificationDestinatario]),
  ],
})
export class RecordatorioModule {}

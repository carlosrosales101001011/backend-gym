import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RecordatorioDestinatarioService } from './recordatorio_destinatario.service';
import { RecordatorioDestinatarioController } from './recordatorio_destinatario.controller';
import { RecordatorioDestinatario } from './entities/recordatorio_destinatario.entity';

@Module({
  controllers: [RecordatorioDestinatarioController],
  providers: [RecordatorioDestinatarioService],
  imports: [TypeOrmModule.forFeature([RecordatorioDestinatario])]
})
export class RecordatorioDestinatarioModule {}

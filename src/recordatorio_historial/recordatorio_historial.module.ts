import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RecordatorioHistorialService } from './recordatorio_historial.service';
import { RecordatorioHistorialController } from './recordatorio_historial.controller';
import { RecordatorioHistorial } from './entities/recordatorio_historial.entity';

@Module({
  controllers: [RecordatorioHistorialController],
  providers: [RecordatorioHistorialService],
  imports: [TypeOrmModule.forFeature([RecordatorioHistorial])]
})
export class RecordatorioHistorialModule {}

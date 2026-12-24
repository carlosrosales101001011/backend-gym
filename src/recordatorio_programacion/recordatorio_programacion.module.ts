import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RecordatorioProgramacionService } from './recordatorio_programacion.service';
import { RecordatorioProgramacionController } from './recordatorio_programacion.controller';
import { RecordatorioProgramacion } from './entities/recordatorio_programacion.entity';

@Module({
  controllers: [RecordatorioProgramacionController],
  providers: [RecordatorioProgramacionService],
  imports: [TypeOrmModule.forFeature([RecordatorioProgramacion])]
})
export class RecordatorioProgramacionModule {}

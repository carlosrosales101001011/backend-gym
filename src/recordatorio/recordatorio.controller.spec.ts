import { Test, TestingModule } from '@nestjs/testing';
import { RecordatorioController } from './recordatorio.controller';
import { RecordatorioService } from './recordatorio.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Recordatorio } from './entities/recordatorio.entity';
import { RecordatorioDestinatario } from 'src/recordatorio_destinatario/entities/recordatorio_destinatario.entity';
import { RecordatorioProgramacion } from 'src/recordatorio_programacion/entities/recordatorio_programacion.entity';
import { RecordatorioHistorial } from 'src/recordatorio_historial/entities/recordatorio_historial.entity';
import { User } from 'src/user/entities/user.entity';
import { Terminologia } from 'src/terminologia/entities/terminologia.entity';

describe('RecordatorioController', () => {
  let controller: RecordatorioController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RecordatorioController],
      providers: [
        RecordatorioService,
        ...[Recordatorio, RecordatorioDestinatario, RecordatorioProgramacion, RecordatorioHistorial, User, Terminologia]
          .map((entidad) => ({ provide: getRepositoryToken(entidad), useValue: {} })),
        { provide: DataSource, useValue: {} },
      ],
    }).compile();

    controller = module.get<RecordatorioController>(RecordatorioController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

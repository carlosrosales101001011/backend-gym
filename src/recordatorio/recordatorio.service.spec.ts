import { Test, TestingModule } from '@nestjs/testing';
import { RecordatorioService } from './recordatorio.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Recordatorio } from './entities/recordatorio.entity';
import { RecordatorioDestinatario } from 'src/recordatorio_destinatario/entities/recordatorio_destinatario.entity';
import { RecordatorioProgramacion } from 'src/recordatorio_programacion/entities/recordatorio_programacion.entity';
import { RecordatorioHistorial } from 'src/recordatorio_historial/entities/recordatorio_historial.entity';
import { User } from 'src/user/entities/user.entity';
import { Terminologia } from 'src/terminologia/entities/terminologia.entity';

describe('RecordatorioService', () => {
  let service: RecordatorioService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecordatorioService,
        ...[Recordatorio, RecordatorioDestinatario, RecordatorioProgramacion, RecordatorioHistorial, User, Terminologia]
          .map((entidad) => ({ provide: getRepositoryToken(entidad), useValue: {} })),
        { provide: DataSource, useValue: {} },
      ],
    }).compile();

    service = module.get<RecordatorioService>(RecordatorioService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

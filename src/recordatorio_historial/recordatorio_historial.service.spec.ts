import { Test, TestingModule } from '@nestjs/testing';
import { RecordatorioHistorialService } from './recordatorio_historial.service';

describe('RecordatorioHistorialService', () => {
  let service: RecordatorioHistorialService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RecordatorioHistorialService],
    }).compile();

    service = module.get<RecordatorioHistorialService>(RecordatorioHistorialService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

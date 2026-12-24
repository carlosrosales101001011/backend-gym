import { Test, TestingModule } from '@nestjs/testing';
import { RecordatorioProgramacionService } from './recordatorio_programacion.service';

describe('RecordatorioProgramacionService', () => {
  let service: RecordatorioProgramacionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RecordatorioProgramacionService],
    }).compile();

    service = module.get<RecordatorioProgramacionService>(RecordatorioProgramacionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

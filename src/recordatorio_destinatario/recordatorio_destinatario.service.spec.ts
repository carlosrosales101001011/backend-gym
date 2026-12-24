import { Test, TestingModule } from '@nestjs/testing';
import { RecordatorioDestinatarioService } from './recordatorio_destinatario.service';

describe('RecordatorioDestinatarioService', () => {
  let service: RecordatorioDestinatarioService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RecordatorioDestinatarioService],
    }).compile();

    service = module.get<RecordatorioDestinatarioService>(RecordatorioDestinatarioService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

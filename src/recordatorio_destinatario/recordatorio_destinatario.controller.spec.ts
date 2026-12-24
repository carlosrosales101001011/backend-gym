import { Test, TestingModule } from '@nestjs/testing';
import { RecordatorioDestinatarioController } from './recordatorio_destinatario.controller';
import { RecordatorioDestinatarioService } from './recordatorio_destinatario.service';

describe('RecordatorioDestinatarioController', () => {
  let controller: RecordatorioDestinatarioController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RecordatorioDestinatarioController],
      providers: [RecordatorioDestinatarioService],
    }).compile();

    controller = module.get<RecordatorioDestinatarioController>(RecordatorioDestinatarioController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

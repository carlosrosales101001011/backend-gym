import { Test, TestingModule } from '@nestjs/testing';
import { RecordatorioHistorialController } from './recordatorio_historial.controller';
import { RecordatorioHistorialService } from './recordatorio_historial.service';

describe('RecordatorioHistorialController', () => {
  let controller: RecordatorioHistorialController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RecordatorioHistorialController],
      providers: [RecordatorioHistorialService],
    }).compile();

    controller = module.get<RecordatorioHistorialController>(RecordatorioHistorialController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

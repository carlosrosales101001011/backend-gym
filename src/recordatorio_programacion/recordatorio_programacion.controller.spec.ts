import { Test, TestingModule } from '@nestjs/testing';
import { RecordatorioProgramacionController } from './recordatorio_programacion.controller';
import { RecordatorioProgramacionService } from './recordatorio_programacion.service';

describe('RecordatorioProgramacionController', () => {
  let controller: RecordatorioProgramacionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RecordatorioProgramacionController],
      providers: [RecordatorioProgramacionService],
    }).compile();

    controller = module.get<RecordatorioProgramacionController>(RecordatorioProgramacionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

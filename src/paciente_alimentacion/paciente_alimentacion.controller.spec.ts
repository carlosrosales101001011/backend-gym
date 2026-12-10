import { Test, TestingModule } from '@nestjs/testing';
import { PacienteAlimentacionController } from './paciente_alimentacion.controller';
import { PacienteAlimentacionService } from './paciente_alimentacion.service';

describe('PacienteAlimentacionController', () => {
  let controller: PacienteAlimentacionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PacienteAlimentacionController],
      providers: [PacienteAlimentacionService],
    }).compile();

    controller = module.get<PacienteAlimentacionController>(PacienteAlimentacionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

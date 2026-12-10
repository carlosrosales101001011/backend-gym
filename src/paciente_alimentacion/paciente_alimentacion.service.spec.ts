import { Test, TestingModule } from '@nestjs/testing';
import { PacienteAlimentacionService } from './paciente_alimentacion.service';

describe('PacienteAlimentacionService', () => {
  let service: PacienteAlimentacionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PacienteAlimentacionService],
    }).compile();

    service = module.get<PacienteAlimentacionService>(PacienteAlimentacionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

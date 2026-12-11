import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PacienteAlimentacion } from './entities/paciente_alimentacion.entity';
import { Persona } from '../persona/entities/persona.entity';
import { Receta } from '../recetas/entities/receta.entity';
import { UserAuditoriaService } from '../user-auditoria/user-auditoria.service';
import { PacienteAlimentacionController } from './paciente_alimentacion.controller';
import { PacienteAlimentacionService } from './paciente_alimentacion.service';

describe('PacienteAlimentacionController', () => {
  let controller: PacienteAlimentacionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PacienteAlimentacionController],
      providers: [
        PacienteAlimentacionService,
        { provide: getRepositoryToken(PacienteAlimentacion), useValue: {} },
        { provide: getRepositoryToken(Persona), useValue: {} },
        { provide: getRepositoryToken(Receta), useValue: {} },
        {
          provide: UserAuditoriaService,
          useValue: { registrarCreate: jest.fn(), registrarUpdate: jest.fn(), registrarDelete: jest.fn() },
        },
      ],
    }).compile();

    controller = module.get<PacienteAlimentacionController>(PacienteAlimentacionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

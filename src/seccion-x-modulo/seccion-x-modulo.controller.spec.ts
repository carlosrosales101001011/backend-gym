import { Test, TestingModule } from '@nestjs/testing';
import { SeccionXModuloController } from './seccion-x-modulo.controller';
import { SeccionXModuloService } from './seccion-x-modulo.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SeccionXModulo } from './entities/seccion-x-modulo.entity';
import { ModuloXUser } from 'src/modulo-x-user/entities/modulo-x-user.entity';

describe('SeccionXModuloController', () => {
  let controller: SeccionXModuloController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SeccionXModuloController],
      providers: [
        SeccionXModuloService,
        { provide: getRepositoryToken(SeccionXModulo), useValue: {} },
        { provide: getRepositoryToken(ModuloXUser), useValue: {} },
      ],
    }).compile();

    controller = module.get<SeccionXModuloController>(SeccionXModuloController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

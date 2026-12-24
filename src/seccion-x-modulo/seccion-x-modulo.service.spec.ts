import { Test, TestingModule } from '@nestjs/testing';
import { SeccionXModuloService } from './seccion-x-modulo.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SeccionXModulo } from './entities/seccion-x-modulo.entity';
import { ModuloXUser } from 'src/modulo-x-user/entities/modulo-x-user.entity';

describe('SeccionXModuloService', () => {
  let service: SeccionXModuloService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SeccionXModuloService,
        { provide: getRepositoryToken(SeccionXModulo), useValue: {} },
        { provide: getRepositoryToken(ModuloXUser), useValue: {} },
      ],
    }).compile();

    service = module.get<SeccionXModuloService>(SeccionXModuloService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

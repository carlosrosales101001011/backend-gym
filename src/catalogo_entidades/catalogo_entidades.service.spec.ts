import { Test, TestingModule } from '@nestjs/testing';
import { CatalogoEntidadesService } from './catalogo_entidades.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CatalogoEntidade } from './entities/catalogo_entidade.entity';

describe('CatalogoEntidadesService', () => {
  let service: CatalogoEntidadesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CatalogoEntidadesService, { provide: getRepositoryToken(CatalogoEntidade), useValue: {} }],
    }).compile();

    service = module.get<CatalogoEntidadesService>(CatalogoEntidadesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { CatalogoEntidadesController } from './catalogo_entidades.controller';
import { CatalogoEntidadesService } from './catalogo_entidades.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CatalogoEntidade } from './entities/catalogo_entidade.entity';

describe('CatalogoEntidadesController', () => {
  let controller: CatalogoEntidadesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CatalogoEntidadesController],
      providers: [CatalogoEntidadesService, { provide: getRepositoryToken(CatalogoEntidade), useValue: {} }],
    }).compile();

    controller = module.get<CatalogoEntidadesController>(CatalogoEntidadesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

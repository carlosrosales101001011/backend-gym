import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotificationTipo } from './entities/notification-tipo.entity';
import { NotificationTipoController } from './notification-tipo.controller';
import { NotificationTipoService } from './notification-tipo.service';

describe('NotificationTipoController', () => {
  let controller: NotificationTipoController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationTipoController],
      providers: [
        NotificationTipoService,
        { provide: getRepositoryToken(NotificationTipo), useValue: {} },
      ],
    }).compile();

    controller = module.get<NotificationTipoController>(NotificationTipoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

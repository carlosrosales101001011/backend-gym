import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotificationRegla } from './entities/notification-regla.entity';
import { NotificationTipo } from './entities/notification-tipo.entity';
import { User } from 'src/user/entities/user.entity';
import { EmpresaSucursal } from 'src/empresa-sucursal/entities/empresa-sucursal.entity';
import { NotificationReglaController } from './notification-regla.controller';
import { NotificationReglaService } from './notification-regla.service';

describe('NotificationReglaController', () => {
  let controller: NotificationReglaController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationReglaController],
      providers: [
        NotificationReglaService,
        { provide: getRepositoryToken(NotificationRegla), useValue: {} },
        { provide: getRepositoryToken(NotificationTipo), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: getRepositoryToken(EmpresaSucursal), useValue: {} },
      ],
    }).compile();

    controller = module.get<NotificationReglaController>(NotificationReglaController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

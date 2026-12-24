import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationTipo } from './entities/notification-tipo.entity';
import { NotificationRegla } from './entities/notification-regla.entity';
import { NotificationDestinatario } from './entities/notification-destinatario.entity';
import { User } from 'src/user/entities/user.entity';
import { Persona } from 'src/persona/entities/persona.entity';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { NotificationMiasService } from './notification-mias.service';
import { NotificationGateway } from './notification.gateway';
import { NotificationEnvio } from './entities/notification-envio.entity';

describe('NotificationController', () => {
  let controller: NotificationController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationController],
      providers: [
        NotificationService,
        NotificationMiasService,
        { provide: NotificationGateway, useValue: { avisarNuevas: jest.fn(), avisarLeidas: jest.fn() } },
        { provide: getRepositoryToken(NotificationEnvio), useValue: {} },
        { provide: getRepositoryToken(Notification), useValue: {} },
        { provide: getRepositoryToken(NotificationTipo), useValue: {} },
        { provide: getRepositoryToken(NotificationRegla), useValue: {} },
        { provide: getRepositoryToken(NotificationDestinatario), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: getRepositoryToken(Persona), useValue: {} },
      ],
    }).compile();

    controller = module.get<NotificationController>(NotificationController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

import { PartialType } from '@nestjs/mapped-types';
import { CreateNotificationTipoDto } from './create-notification-tipo.dto';

export class UpdateNotificationTipoDto extends PartialType(CreateNotificationTipoDto) {}

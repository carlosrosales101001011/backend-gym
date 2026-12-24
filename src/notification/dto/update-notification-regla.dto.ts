import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateNotificationReglaDto } from './create-notification-regla.dto';

/** El tipo de notificación de una regla no cambia */
export class UpdateNotificationReglaDto extends PartialType(OmitType(CreateNotificationReglaDto, ['id_tipo_notification'] as const)) {}

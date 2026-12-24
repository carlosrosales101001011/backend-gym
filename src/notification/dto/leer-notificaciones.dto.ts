import { ArrayUnique, IsArray, IsInt, IsOptional } from "class-validator";

/** Qué notificaciones del usuario se marcan como leídas; sin ids = todas */
export class LeerNotificacionesDto {
    @IsArray()
    @ArrayUnique()
    @IsInt({ each: true })
    @IsOptional()
    ids_destinatario?: number[]; // NOTIFICATION_DESTINATARIO.ENTITY=>[id]
}

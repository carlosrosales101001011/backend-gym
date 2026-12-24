import { Type } from "class-transformer";
import { IsDate, IsInt, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

/** id_empresa no se recibe: es la del usuario logueado */
export class CreateNotificationDto {
    @IsInt()
    id_tipo_notification!: number; // NOTIFICATION_TIPO.ENTITY=>[id]

    /** null o sin enviar = creada a mano (sin regla) */
    @IsInt()
    @IsOptional()
    id_regla?: number | null; // NOTIFICATION_REGLA.ENTITY=>[id]

    @IsString()
    @MinLength(1)
    @MaxLength(250)
    titulo!: string;

    @IsString()
    @IsOptional()
    mensaje?: string | null;

    @IsString()
    @MaxLength(20)
    @IsOptional()
    prioridad?: string | null;

    @IsString()
    @MaxLength(50)
    @IsOptional()
    referencia_tipo?: string | null;

    @IsInt()
    @IsOptional()
    id_referencia?: number | null;

    @Type(() => Date)
    @IsDate()
    @IsOptional()
    fecha_programada?: Date | null;
}

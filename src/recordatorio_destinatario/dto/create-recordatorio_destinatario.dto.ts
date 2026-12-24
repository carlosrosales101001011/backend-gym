import { Type } from "class-transformer";
import { IsDate, IsIn, IsInt, IsOptional } from "class-validator";
import { ESTADOS_DESTINATARIO_RECORDATORIO, type EstadoDestinatarioRecordatorio } from "../entities/recordatorio_destinatario.entity";

export class CreateRecordatorioDestinatarioDto {
    @IsInt()
    id_recordatorio!: number; // RECORDATORIO.ENTITY=>[id]

    @IsInt()
    id_user!: number; // USER.ENTITY=>[id]

    @IsIn(ESTADOS_DESTINATARIO_RECORDATORIO, { message: `El estado debe ser: ${ESTADOS_DESTINATARIO_RECORDATORIO.join(', ')}` })
    @IsOptional()
    estado?: EstadoDestinatarioRecordatorio;

    @Type(() => Date)
    @IsDate()
    @IsOptional()
    fecha_completado?: Date | null;
}

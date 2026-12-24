import { Type } from "class-transformer";
import { IsDate, IsIn, IsInt, IsOptional } from "class-validator";
import { RECURRENCIAS_RECORDATORIO, type RecurrenciaRecordatorio } from "../entities/recordatorio_programacion.entity";

/** estado, fecha_ejecucion y clave_unica no se reciben: los pone el sistema al programar y al avisar */
export class CreateRecordatorioProgramacionDto {
    @IsInt()
    id_recordatorio!: number; // RECORDATORIO.ENTITY=>[id]

    @Type(() => Date)
    @IsDate()
    fecha_programada!: Date;

    @IsIn(RECURRENCIAS_RECORDATORIO, { message: `La recurrencia debe ser: ${RECURRENCIAS_RECORDATORIO.join(', ')}` })
    @IsOptional()
    recurrencia?: RecurrenciaRecordatorio;
}

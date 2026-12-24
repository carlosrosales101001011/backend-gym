import { Type } from "class-transformer";
import { IsDate, IsIn, IsOptional } from "class-validator";
import { CreateRecordatorioDto } from "./create-recordatorio.dto";
import { RECURRENCIAS_RECORDATORIO, type RecurrenciaRecordatorio } from "src/recordatorio_programacion/entities/recordatorio_programacion.entity";

/** Recordatorio que crea el usuario para sí mismo: los datos del recordatorio más cuándo avisa */
export class CrearMiRecordatorioDto extends CreateRecordatorioDto {
    /** Primer aviso (ISO); si se repite, los siguientes parten de aquí */
    @Type(() => Date)
    @IsDate()
    fecha_programada!: Date;

    @IsIn(RECURRENCIAS_RECORDATORIO, { message: `La recurrencia debe ser: ${RECURRENCIAS_RECORDATORIO.join(', ')}` })
    @IsOptional()
    recurrencia?: RecurrenciaRecordatorio;
}

import { IsIn, IsInt, IsOptional, IsString } from "class-validator";
import { ACCIONES_HISTORIAL_RECORDATORIO, type AccionHistorialRecordatorio } from "../entities/recordatorio_historial.entity";

/** id_user no se recibe: es el del usuario logueado (o null si lo registra el sistema); fecha la pone la base */
export class CreateRecordatorioHistorialDto {
    @IsInt()
    id_recordatorio!: number; // RECORDATORIO.ENTITY=>[id]

    @IsIn(ACCIONES_HISTORIAL_RECORDATORIO, { message: `La acción debe ser: ${ACCIONES_HISTORIAL_RECORDATORIO.join(', ')}` })
    accion!: AccionHistorialRecordatorio;

    @IsString()
    @IsOptional()
    detalle?: string | null;
}

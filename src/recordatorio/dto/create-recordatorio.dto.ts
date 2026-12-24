import { IsIn, IsInt, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { ORIGENES_RECORDATORIO, PRIORIDADES_RECORDATORIO, ESTADOS_RECORDATORIO, type OrigenRecordatorio, type PrioridadRecordatorio, type EstadoRecordatorio } from "../entities/recordatorio.entity";

/** id_empresa e id_user_created no se reciben: son los del usuario logueado; fecha_creacion la pone la base */
export class CreateRecordatorioDto {
    /** null o sin enviar = de toda la empresa */
    @IsInt()
    @IsOptional()
    id_sucursal?: number | null; // EMPRESA_SUCURSAL.ENTITY=>[id]

    @IsInt()
    id_tipo!: number; // TERMINOLOGIA.ENTITY=>[id]

    @IsString()
    @MinLength(1)
    @MaxLength(250)
    titulo!: string;

    @IsString()
    @IsOptional()
    descripcion?: string | null;

    @IsIn(ORIGENES_RECORDATORIO, { message: `El origen debe ser: ${ORIGENES_RECORDATORIO.join(', ')}` })
    @IsOptional()
    origen?: OrigenRecordatorio;

    @IsIn(PRIORIDADES_RECORDATORIO, { message: `La prioridad debe ser: ${PRIORIDADES_RECORDATORIO.join(', ')}` })
    @IsOptional()
    prioridad?: PrioridadRecordatorio;

    @IsIn(ESTADOS_RECORDATORIO, { message: `El estado debe ser: ${ESTADOS_RECORDATORIO.join(', ')}` })
    @IsOptional()
    estado?: EstadoRecordatorio;

    @IsInt()
    @IsOptional()
    id_entidad?: number | null; // TERMINOLOGIA.ENTITY=>[id]

    @IsInt()
    @IsOptional()
    referencia_id?: number | null;
}

import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Min } from "class-validator";

/** Valores de notification_regla.frecuencia */
export const FRECUENCIAS_REGLA = ['UNA_VEZ', 'DIARIA', 'SEMANAL', 'MENSUAL'] as const;

/** id_empresa no se recibe: es la del usuario logueado */
export class CreateNotificationReglaDto {
    @IsInt()
    id_tipo_notification!: number; // NOTIFICATION_TIPO.ENTITY=>[id]

    /** null o sin enviar = todas las sucursales */
    @IsInt()
    @IsOptional()
    id_sucursal?: number | null; // EMPRESA_SUCURSAL.ENTITY=>[id]

    @IsInt()
    @Min(0)
    @IsOptional()
    dias_anticipacion?: number | null;

    @IsIn(FRECUENCIAS_REGLA)
    @IsOptional()
    frecuencia?: string | null;

    /** Mensaje de las notificaciones que genera la regla */
    @IsString()
    @IsOptional()
    mensaje?: string | null;

    @IsBoolean()
    @IsOptional()
    is_active?: boolean;
}

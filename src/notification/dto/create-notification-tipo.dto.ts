import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateNotificationTipoDto {
    @IsString()
    @MinLength(1)
    @MaxLength(50)
    codigo!: string;

    @IsString()
    @MinLength(1)
    @MaxLength(150)
    nombre!: string;

    @IsString()
    @MaxLength(100)
    @IsOptional()
    categoria?: string | null;

    @IsString()
    @MaxLength(20)
    @IsOptional()
    prioridad_default?: string | null;

    /** Nombre de un ícono del front (IconCR); null = sin ícono */
    @IsString()
    @MaxLength(100)
    @IsOptional()
    icono?: string | null;

    @IsBoolean()
    @IsOptional()
    is_active?: boolean;
}

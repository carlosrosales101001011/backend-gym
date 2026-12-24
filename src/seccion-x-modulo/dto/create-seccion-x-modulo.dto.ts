import { IsBoolean, IsInt, IsOptional, IsString, Matches } from "class-validator";

export class CreateSeccionXModuloDto {
    @IsInt()
    id_modulo?: number;
    @IsString()
    label?: string;
    @IsString()
    @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, { message: 'url debe estar en minúsculas, con letras, números y guiones (ej. mis-recordatorios)' })
    url?: string;
    @IsString()
    @IsOptional()
    subseccion?: string;
    @IsString()
    @IsOptional()
    icon?: string;
    @IsBoolean()
    @IsOptional()
    flag?: boolean;
}

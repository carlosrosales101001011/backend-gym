import { IsBoolean, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateEmpresaDto {
    @IsString()
    @MaxLength(250)
    razon_social?: string;

    @IsString()
    @MaxLength(250)
    @IsOptional()
    nombre_comercial?: string;

    @IsString()
    @MaxLength(20)
    ruc?: string;

    @IsString()
    @MaxLength(250)
    @IsOptional()
    direccion_fiscal?: string;

    @IsBoolean()
    @IsOptional()
    flag?: boolean;
}

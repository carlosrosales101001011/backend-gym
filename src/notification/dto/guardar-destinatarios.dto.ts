import { ArrayUnique, IsArray, IsInt } from "class-validator";

/** Quiénes reciben la notificación: reemplaza a los anteriores (los que no vienen se quitan) */
export class GuardarDestinatariosDto {
    @IsArray()
    @ArrayUnique()
    @IsInt({ each: true })
    ids_user!: number[]; // USER.ENTITY=>[id]
}

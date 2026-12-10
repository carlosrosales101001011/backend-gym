import { Transform } from "class-transformer";
import { IsInt, IsNotEmpty, IsString, Matches, MaxLength, Min } from "class-validator";

/** Quita espacios al inicio y al final de un texto */
const recortar = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class CreatePacienteAlimentacionDto {
    @IsInt()
    @Min(1)
    id_cli!: number; // PERSONA.ENTITY (id_tipo 2)=>[id]

    @IsInt()
    @Min(1)
    id_receta!: number; // RECETA.ENTITY=>[id]

    /** Hora del día en 24 h: HH:mm (o HH:mm:ss) */
    @Matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, { message: 'La hora debe tener el formato HH:mm' })
    hora!: string;

    /** Nombre de la comida: Desayuno, Media mañana, Almuerzo... */
    @Transform(recortar)
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    nombre_hora!: string;
}

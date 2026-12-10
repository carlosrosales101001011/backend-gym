import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

/** Comida del plan de alimentación de un paciente: qué receta come y a qué hora (ej. 07:30 Desayuno) */
@Entity({ name: 'paciente_alimentacion' })
export class PacienteAlimentacion {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'int' })
    id_cli?: number; // PERSONA.ENTITY (id_tipo 2)=>[id]

    @Column({ type: 'int' })
    id_receta?: number; // RECETA.ENTITY=>[id]

    @Column({ type: 'time' })
    hora?: string; // HH:mm

    @Column({ type: 'varchar', length: 50 })
    nombre_hora?: string; // Desayuno, Media mañana, Almuerzo...

    @Column('bit', {
        default: true,
        select: false
    })
    flag?: boolean;
}

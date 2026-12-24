import { Modulo } from "src/modulo/entities/modulo.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

/** Sección de un módulo (pantalla a la que se entra en /:url_modulo/:url) */
@Entity('seccion_x_modulo')
export class SeccionXModulo {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column('int')
    id_modulo?: number;

    @Column('varchar', { length: 150 })
    label?: string;

    @Column('varchar', { length: 150 })
    url?: string;

    // Grupo del menú lateral donde va la sección (ej. 'Recordatorios'); null = sin grupo
    @Column('varchar', { length: 150, nullable: true })
    subseccion?: string;

    // Nombre del ícono de IconCR (front)
    @Column('varchar', { length: 150, nullable: true })
    icon?: string;

    @Column('bit', {
        default: true,
        select: false
    })
    flag?: boolean;

    @ManyToOne(() => Modulo)
    @JoinColumn({ name: 'id_modulo' })
    modulo?: Modulo;
}

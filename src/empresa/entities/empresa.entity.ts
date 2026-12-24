import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity({ name: 'empresa' })
export class Empresa {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'varchar', length: 250 })
    razon_social?: string;

    @Column({ type: 'varchar', length: 250, nullable: true })
    nombre_comercial?: string;

    @Column({ type: 'varchar', length: 20 })
    ruc?: string;

    @Column({ type: 'varchar', length: 250, nullable: true })
    direccion_fiscal?: string;

    /** uid_location del logo de la empresa en blob_storage (la última imagen vigente es el logo) */
    @Column('varchar', { length: 150, nullable: true })
    uidimagen_avatar?: string;

    @Column('bit', {
        default: true,
        select: false
    })
    flag?: boolean;
}

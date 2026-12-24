import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

/** Catálogo de propiedades por categoría de entidad */
@Entity({ name: 'catalogo_entidades' })
export class CatalogoEntidade {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'varchar', length: 100 })
    categoria?: string;

    @Column({ type: 'varchar', length: 100 })
    propiedad?: string;

    @Column({ type: 'varchar', length: 500, nullable: true })
    descripcion?: string | null;
}

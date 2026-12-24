import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

/** Catálogo de tipos de notificación (ej. vencimiento de membresía, cita por confirmar) */
@Entity({ name: 'notification_tipo' })
export class NotificationTipo {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'varchar', length: 50 })
    codigo?: string;

    @Column({ type: 'varchar', length: 150 })
    nombre?: string;

    @Column({ type: 'varchar', length: 100, nullable: true })
    categoria?: string | null;

    /** Prioridad con la que nacen las notificaciones de este tipo */
    @Column({ type: 'varchar', length: 20, nullable: true })
    prioridad_default?: string | null;

    /** Nombre de un ícono del front (IconCR); null = sin ícono */
    @Column({ type: 'varchar', length: 100, nullable: true })
    icono?: string | null;

    @Column('bit', { default: true })
    is_active?: boolean;

    @Column('bit', {
        default: true,
        select: false
    })
    flag?: boolean;
}

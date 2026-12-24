import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

/** Una notificación generada (el contenido); a quién llega está en notification_destinatario */
@Entity({ name: 'notification' })
export class Notification {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'int' })
    id_empresa?: number; // EMPRESA.ENTITY=>[id]

    @Column({ type: 'int' })
    id_tipo_notification?: number; // NOTIFICATION_TIPO.ENTITY=>[id]

    /** null: creada a mano, no por una regla */
    @Column({ type: 'int', nullable: true })
    id_regla?: number | null; // NOTIFICATION_REGLA.ENTITY=>[id]

    @Column({ type: 'varchar', length: 250 })
    titulo?: string;

    @Column({ type: 'varchar', length: 'MAX', nullable: true })
    mensaje?: string | null;

    @Column({ type: 'varchar', length: 20, nullable: true })
    prioridad?: string | null;

    /** Qué registro originó la notificación (ej. 'venta', 'agenda_nutricionista') junto con id_referencia */
    @Column({ type: 'varchar', length: 50, nullable: true })
    referencia_tipo?: string | null;

    @Column({ type: 'int', nullable: true })
    id_referencia?: number | null;

    @Column({ type: 'datetime2', nullable: true })
    fecha_programada?: Date | null;
}

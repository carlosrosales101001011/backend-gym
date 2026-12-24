import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

/** Un usuario que recibe una notificación, con su estado de lectura */
@Entity({ name: 'notification_destinatario' })
export class NotificationDestinatario {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'int' })
    id_notification?: number; // NOTIFICATION.ENTITY=>[id]

    @Column({ type: 'int' })
    id_user?: number; // USER.ENTITY=>[id]

    @Column('bit', { default: false })
    leido?: boolean;

    @Column({ type: 'datetime2', nullable: true })
    fecha_lectura?: Date;

    @Column('bit', { default: false })
    archivado?: boolean;
}

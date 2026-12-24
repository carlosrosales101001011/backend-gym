import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

/** Por qué canal quiere (o no) recibir un usuario cada tipo de notificación */
@Entity({ name: 'notification_preferencia' })
export class NotificationPreferencia {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'int' })
    id_user?: number; // USER.ENTITY=>[id]

    @Column({ type: 'int' })
    id_tipo_notification?: number; // NOTIFICATION_TIPO.ENTITY=>[id]

    @Column({ type: 'int' })
    id_canal?: number; // TERMINOLOGIA.ENTITY=>[id]

    @Column('bit', { default: true })
    habilitado?: boolean;
}

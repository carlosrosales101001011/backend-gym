import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

/** Cuándo y para quién se genera un tipo de notificación en una empresa (y opcionalmente una sucursal) */
@Entity({ name: 'notification_regla' })
export class NotificationRegla {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'int' })
    id_empresa?: number; // EMPRESA.ENTITY=>[id]

    @Column({ type: 'int' })
    id_tipo_notification?: number; // NOTIFICATION_TIPO.ENTITY=>[id]

    /** null: aplica a todas las sucursales */
    @Column({ type: 'int', nullable: true })
    id_sucursal?: number | null; // EMPRESA_SUCURSAL.ENTITY=>[id]

    /** Días antes del evento en que se avisa */
    @Column({ type: 'int', nullable: true })
    dias_anticipacion?: number | null;

    @Column({ type: 'varchar', length: 50, nullable: true })
    frecuencia?: string | null;

    /** Mensaje de las notificaciones que genera la regla */
    @Column({ type: 'varchar', length: 'MAX', nullable: true })
    mensaje?: string | null;

    /** Condiciones extra en JSON */
    @Column({ type: 'varchar', length: 'MAX', nullable: true })
    condicion_json?: string | null;

    @Column('bit', { default: true })
    is_active?: boolean;
}

import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

/** Estados de un recordatorio para cada usuario que lo recibe */
export const ESTADOS_DESTINATARIO_RECORDATORIO = [
    'PENDIENTE',  // Aún no lo atiende
    'COMPLETADO', // Lo marcó como hecho
    'DESCARTADO', // Lo quitó de sus recordatorios
] as const;
export type EstadoDestinatarioRecordatorio = typeof ESTADOS_DESTINATARIO_RECORDATORIO[number];

/** Un usuario al que se le recuerda un recordatorio, con su estado */
@Entity({ name: 'recordatorio_destinatario' })
export class RecordatorioDestinatario {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'int' })
    id_recordatorio?: number; // RECORDATORIO.ENTITY=>[id]

    @Column({ type: 'int' })
    id_user?: number; // USER.ENTITY=>[id]

    @Column({ type: 'varchar', length: 20, default: 'PENDIENTE' })
    estado?: EstadoDestinatarioRecordatorio;

    @Column({ type: 'datetime2', nullable: true })
    fecha_completado?: Date | null;
}

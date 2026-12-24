import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

/** Qué pasó con el recordatorio */
export const ACCIONES_HISTORIAL_RECORDATORIO = [
    'CREADO',
    'EDITADO',
    'PAUSADO',
    'ACTIVADO',
    'AVISADO',    // El sistema le recordó al usuario
    'COMPLETADO',
    'CANCELADO',
] as const;
export type AccionHistorialRecordatorio = typeof ACCIONES_HISTORIAL_RECORDATORIO[number];

/** Historial de un recordatorio: quién hizo qué y cuándo */
@Entity({ name: 'recordatorio_historial' })
export class RecordatorioHistorial {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'int' })
    id_recordatorio?: number; // RECORDATORIO.ENTITY=>[id]

    /** null: lo hizo el sistema (ej. AVISADO) */
    @Column({ type: 'int', nullable: true })
    id_user?: number | null; // USER.ENTITY=>[id]

    @Column({ type: 'varchar', length: 20 })
    accion?: AccionHistorialRecordatorio;

    @CreateDateColumn({ type: 'datetime2' })
    fecha?: Date;

    @Column({ type: 'varchar', length: 'MAX', nullable: true })
    detalle?: string | null;
}

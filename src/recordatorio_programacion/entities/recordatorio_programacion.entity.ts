import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

/** Cada cuánto se repite el aviso */
export const RECURRENCIAS_RECORDATORIO = ['UNA_VEZ', 'DIARIA', 'SEMANAL', 'MENSUAL', 'ANUAL'] as const;
export type RecurrenciaRecordatorio = typeof RECURRENCIAS_RECORDATORIO[number];

/** Estados de un aviso programado */
export const ESTADOS_PROGRAMACION_RECORDATORIO = [
    'PENDIENTE', // Aún no llega su fecha
    'EJECUTADO', // Ya se avisó
    'FALLIDO',   // Hubo un error al avisar
    'CANCELADO', // Se canceló antes de avisar
] as const;
export type EstadoProgramacionRecordatorio = typeof ESTADOS_PROGRAMACION_RECORDATORIO[number];

/** Cuándo avisa un recordatorio (un aviso por fila) */
@Entity({ name: 'recordatorio_programacion' })
export class RecordatorioProgramacion {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'int' })
    id_recordatorio?: number; // RECORDATORIO.ENTITY=>[id]

    @Column({ type: 'datetime2' })
    fecha_programada?: Date;

    @Column({ type: 'varchar', length: 20, default: 'UNA_VEZ' })
    recurrencia?: RecurrenciaRecordatorio;

    @Column({ type: 'varchar', length: 20, default: 'PENDIENTE' })
    estado?: EstadoProgramacionRecordatorio;

    @Column({ type: 'datetime2', nullable: true })
    fecha_ejecucion?: Date | null;

    /** Evita programar (o ejecutar) dos veces el mismo aviso, ej. "15-2026-12-24T08:00" (id_recordatorio-fecha) */
    @Index({ unique: true })
    @Column({ type: 'varchar', length: 100 })
    clave_unica?: string;
}

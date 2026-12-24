import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

/** De dónde salió el recordatorio */
export const ORIGENES_RECORDATORIO = [
    'MANUAL',  // Lo creó un usuario
    'SISTEMA', // Lo generó el sistema (ej. a partir de una cita o una membresía)
] as const;
export type OrigenRecordatorio = typeof ORIGENES_RECORDATORIO[number];

export const PRIORIDADES_RECORDATORIO = ['BAJA', 'MEDIA', 'ALTA'] as const;
export type PrioridadRecordatorio = typeof PRIORIDADES_RECORDATORIO[number];

/** Estados de un recordatorio */
export const ESTADOS_RECORDATORIO = [
    'ACTIVO',     // Sigue avisando según su programación
    'PAUSADO',    // No avisa hasta que se vuelva a activar
    'FINALIZADO', // Ya no tiene avisos pendientes
    'CANCELADO',  // Se dio de baja
] as const;
export type EstadoRecordatorio = typeof ESTADOS_RECORDATORIO[number];

/** Recordatorio: qué se recuerda, de qué empresa/sucursal y a qué registro del sistema se refiere (opcional) */
@Entity({ name: 'recordatorio' })
export class Recordatorio {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'int' })
    id_empresa?: number; // EMPRESA.ENTITY=>[id]

    /** null: de toda la empresa */
    @Column({ type: 'int', nullable: true })
    id_sucursal?: number | null; // EMPRESA_SUCURSAL.ENTITY=>[id]

    @Column({ type: 'int' })
    id_tipo?: number; // TERMINOLOGIA.ENTITY=>[id]

    @Column({ type: 'int' })
    id_user_created?: number; // USER.ENTITY=>[id]

    @Column({ type: 'varchar', length: 250 })
    titulo?: string;

    @Column({ type: 'varchar', length: 'MAX', nullable: true })
    descripcion?: string | null;

    @Column({ type: 'varchar', length: 20, default: 'MANUAL' })
    origen?: OrigenRecordatorio;

    @Column({ type: 'varchar', length: 20, default: 'MEDIA' })
    prioridad?: PrioridadRecordatorio;

    @Column({ type: 'varchar', length: 20, default: 'ACTIVO' })
    estado?: EstadoRecordatorio;

    /** Tipo de registro al que se refiere (ej. cliente, cita); null si no se refiere a ninguno */
    @Column({ type: 'int', nullable: true })
    id_entidad?: number | null; // TERMINOLOGIA.ENTITY=>[id]

    /** Id del registro al que se refiere (en la tabla de id_entidad) */
    @Column({ type: 'int', nullable: true })
    referencia_id?: number | null;

    @CreateDateColumn({ type: 'datetime2' })
    fecha_creacion?: Date;
}

import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

/** Estados de un envío */
export const ESTADOS_ENVIO = [
    'PENDIENTE',  // Registrada, aún no se intenta enviar
    'PROCESANDO', // El sistema está intentando enviarla
    'ENVIADO',    // El proveedor la aceptó, sin confirmar la entrega
    'ENTREGADO',  // Se confirmó que llegó al destinatario
    'LEIDO',      // Se confirmó que el destinatario la abrió o leyó
    'FALLIDO',    // Hubo un error durante el envío
    'CANCELADO',  // El sistema la canceló antes de completarla
] as const;
export type EstadoEnvio = typeof ESTADOS_ENVIO[number];

/** Intento de entrega de una notificación a un destinatario por un canal (correo, WhatsApp, etc.) */
@Entity({ name: 'notification_envio' })
export class NotificationEnvio {
    @PrimaryGeneratedColumn('increment')
    id?: number;

    @Column({ type: 'int' })
    id_destinatario?: number; // NOTIFICATION_DESTINATARIO.ENTITY=>[id]

    @Column({ type: 'int' })
    id_canal?: number; // TERMINOLOGIA.ENTITY=>[id]

    @Column({ type: 'varchar', length: 20, default: 'PENDIENTE' })
    estado?: EstadoEnvio;

    @Column({ type: 'int', default: 0 })
    intentos?: number;

    /** Id del mensaje que devuelve el proveedor */
    @Column({ type: 'varchar', length: 150, nullable: true })
    code_proveedor_mensaje?: string;

    @Column({ type: 'datetime2', nullable: true })
    fecha_envio?: Date;

    @Column({ type: 'datetime2', nullable: true })
    fecha_entrega?: Date;

    @Column({ type: 'varchar', length: 1000, nullable: true })
    error_detalle?: string;
}

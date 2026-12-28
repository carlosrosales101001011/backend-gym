import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm";

@Entity({ name: 'persona' })
export class Persona {
    @PrimaryGeneratedColumn('increment')
    id?:number;

    @Column('varchar', {
        length: 150
    })
    uid?:string;

    @Column('varchar', {
        length: 10,
        nullable: true
    })
    person_code?:string;

    @CreateDateColumn()
    fecha_registro?:Date; // Se asigna automáticamente al INSERT (fecha + hora)

    // Fecha y hora de registro, automática al crear la persona (NOT NULL con GETDATE() por defecto:
    // las personas que ya existían al agregar la columna toman esa fecha)
    @CreateDateColumn()
    createdAt?:Date;

    // Fecha y hora de la última modificación; automática en cada UPDATE (GETDATE() por defecto)
    @UpdateDateColumn()
    updatedAt?:Date;

    // Usuario que registró la persona; 0 si no se sabe (las que ya existían)
    @Column('int', { default: 0 })
    iduser_created?:number;

    // Usuario que la modificó por última vez; 0 si no se sabe
    @Column('int', { default: 0 })
    iduser_lastupdate?:number;

    @Column('varchar', {
        length: 150,
        nullable: true
    })
    uid_avatar?:string;

    @Column('text', {
        nullable: true
    })
    url_avatar?:string;

    // Url de la última imagen vigente del avatar en blob_storage (uid_location = uid_avatar); '' si se quitó la foto
    @Column('text', {
        nullable: true
    })
    url_avatar_ultimo?:string;

    // Encuadre (x, y, zoom) de esa última imagen, copiado de blob_storage; null si no tiene foto
    @Column('float', { nullable: true })
    avatar_x_ultimo?:number | null;

    @Column('float', { nullable: true })
    avatar_y_ultimo?:number | null;

    @Column('float', { nullable: true })
    avatar_zoom_ultimo?:number | null;
    
    @Column('varchar', {
        length: 150
    })
    nombres?:string;

    @Column('varchar', {
        length: 150
    })
    apodo?:string;

    @Column('varchar', {
        length: 150
    })
    apellido_paterno?:string;
    
    @Column('varchar', {
        length: 150
    })
    apellido_materno?:string;
    
    @Column('int')
    id_tipo?:number; // EMPLEADO: 1, CLIENTE: 2, PROVEEDOR: 3, PACIENTE: 4, USUARIO: 5, OTRO: 6

    @Column('varchar', {length: 100, nullable: true})
    label_tipo?:string; // EMPLEADO: 1, CLIENTE: 2, PROVEEDOR: 3, PACIENTE: 4, USUARIO: 5, OTRO: 6

    // Subtipo dentro de id_tipo; sin subtipo: 0 y '' (las ya registradas se completan en PersonaService.onModuleInit)
    @Column('int', { nullable: true, default: 0 })
    id_subtipo?:number;

    @Column('varchar', {length: 100, nullable: true, default: ''})
    label_subtipo?:string;

    @Column('int')
    id_estado?:number;

    @Column('varchar', {length: 40, nullable: true})
    label_estado?:string; // EMPLEADO: 1, CLIENTE: 2, PROVEEDOR: 3, PACIENTE: 4, USUARIO: 5, OTRO: 6

    @Column('int')
    id_tipo_documento?:number; //
    
    @Column('varchar', {
        length: 80,
        nullable: true
    })
    label_tipo_documento?:string;

    @Column('varchar', {
        length: 80
    })
    numero_documento?:string;
    
    @Column('date', {nullable: true})
    fecha_nacimiento?:Date;

    @Column('int')
    id_genero?:number;
    
    @Column('varchar', {
        length: 80,
        nullable: true
    })
    label_genero?:string;

    @Column('int')
    id_estado_civil?:number;
    
    @Column('varchar', {
        length: 80,
        nullable: true
    })
    label_estado_civil?:string;

    @Column('int')
    id_nacionalidad?:number;

    @Column('varchar', {
        length: 120,
        nullable: true
    })
    label_nacionalidad?:string;

    @Column('varchar', {
        length: 50
    })
    telefono?:string;
    
    @Column('varchar', {
        length: 250
    })
    email_personal?:string;
    
    @Column('varchar', {
        length: 250
    })
    email_corporativo?:string;
    
    @Column('int')
    id_distrito?:number;
    
    @Column('varchar', {
        length: 120,
        nullable: true
    })
    label_distrito?:string;
    
    @Column('varchar', {
        length: 250
    })
    direccion?:string;
    
    @Column('int', {
        
    })
    id_empresa?:number;

    @Column('int')
    id_sucursal?:number;

    @Column('varchar', {
        length: 130
    })
    uid_comentario?:string;
    @Column('varchar', {
        length: 130
    })
    uid_contactoEmergencia?:string; //CONTACTO DE EMERGENCIA O CONTACTO DE REFERENCIA O CONTACTO DE REPRESENTANTE

    // Ubicación de sus archivos en blob_storage (uid_location); se crea al registrar la persona
    @Column('varchar', { length: 130, nullable: true })
    uid_archivos?:string;
    @Column('bit', {
        default: true,
        select: false
    })
    flag?: boolean;
}

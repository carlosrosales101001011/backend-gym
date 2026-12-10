import { PartialType } from '@nestjs/mapped-types';
import { CreatePacienteAlimentacionDto } from './create-paciente_alimentacion.dto';

export class UpdatePacienteAlimentacionDto extends PartialType(CreatePacienteAlimentacionDto) {}

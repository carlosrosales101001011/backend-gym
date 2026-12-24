import { PartialType } from '@nestjs/mapped-types';
import { CreateRecordatorioHistorialDto } from './create-recordatorio_historial.dto';

export class UpdateRecordatorioHistorialDto extends PartialType(CreateRecordatorioHistorialDto) {}

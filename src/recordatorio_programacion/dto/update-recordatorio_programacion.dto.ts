import { PartialType } from '@nestjs/mapped-types';
import { CreateRecordatorioProgramacionDto } from './create-recordatorio_programacion.dto';

export class UpdateRecordatorioProgramacionDto extends PartialType(CreateRecordatorioProgramacionDto) {}

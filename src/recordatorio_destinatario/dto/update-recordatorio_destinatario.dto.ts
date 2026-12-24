import { PartialType } from '@nestjs/mapped-types';
import { CreateRecordatorioDestinatarioDto } from './create-recordatorio_destinatario.dto';

export class UpdateRecordatorioDestinatarioDto extends PartialType(CreateRecordatorioDestinatarioDto) {}

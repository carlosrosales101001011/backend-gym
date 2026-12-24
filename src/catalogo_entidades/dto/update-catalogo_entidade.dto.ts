import { PartialType } from '@nestjs/mapped-types';
import { CreateCatalogoEntidadeDto } from './create-catalogo_entidade.dto';

export class UpdateCatalogoEntidadeDto extends PartialType(CreateCatalogoEntidadeDto) {}

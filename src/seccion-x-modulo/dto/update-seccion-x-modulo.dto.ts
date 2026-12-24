import { PartialType } from '@nestjs/mapped-types';
import { CreateSeccionXModuloDto } from './create-seccion-x-modulo.dto';

export class UpdateSeccionXModuloDto extends PartialType(CreateSeccionXModuloDto) {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogoEntidadesService } from './catalogo_entidades.service';
import { CatalogoEntidadesController } from './catalogo_entidades.controller';
import { CatalogoEntidade } from './entities/catalogo_entidade.entity';

@Module({
  controllers: [CatalogoEntidadesController],
  providers: [CatalogoEntidadesService],
  imports: [TypeOrmModule.forFeature([CatalogoEntidade])],
})
export class CatalogoEntidadesModule {}

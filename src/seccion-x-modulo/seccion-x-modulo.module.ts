import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeccionXModuloService } from './seccion-x-modulo.service';
import { SeccionXModuloController } from './seccion-x-modulo.controller';
import { SeccionXModulo } from './entities/seccion-x-modulo.entity';
import { ModuloXUser } from 'src/modulo-x-user/entities/modulo-x-user.entity';
import { UserModule } from 'src/user/user.module';

@Module({
  controllers: [SeccionXModuloController],
  providers: [SeccionXModuloService],
  imports: [UserModule, TypeOrmModule.forFeature([SeccionXModulo, ModuloXUser])]
})
export class SeccionXModuloModule {}

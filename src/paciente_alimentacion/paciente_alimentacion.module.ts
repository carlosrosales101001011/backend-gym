import { UserAuditoriaModule } from 'src/user-auditoria/user-auditoria.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PacienteAlimentacionService } from './paciente_alimentacion.service';
import { PacienteAlimentacionController } from './paciente_alimentacion.controller';
import { PacienteAlimentacion } from './entities/paciente_alimentacion.entity';
import { Persona } from 'src/persona/entities/persona.entity';
import { Receta } from 'src/recetas/entities/receta.entity';

@Module({
  controllers: [PacienteAlimentacionController],
  providers: [PacienteAlimentacionService],
  imports: [TypeOrmModule.forFeature([PacienteAlimentacion, Persona, Receta]), UserAuditoriaModule],
})
export class PacienteAlimentacionModule {}

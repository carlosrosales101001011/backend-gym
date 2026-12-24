import { Injectable } from '@nestjs/common';
import { CreateRecordatorioProgramacionDto } from './dto/create-recordatorio_programacion.dto';
import { UpdateRecordatorioProgramacionDto } from './dto/update-recordatorio_programacion.dto';

@Injectable()
export class RecordatorioProgramacionService {
  create(createRecordatorioProgramacionDto: CreateRecordatorioProgramacionDto) {
    return 'This action adds a new recordatorioProgramacion';
  }

  findAll() {
    return `This action returns all recordatorioProgramacion`;
  }

  findOne(id: number) {
    return `This action returns a #${id} recordatorioProgramacion`;
  }

  update(id: number, updateRecordatorioProgramacionDto: UpdateRecordatorioProgramacionDto) {
    return `This action updates a #${id} recordatorioProgramacion`;
  }

  remove(id: number) {
    return `This action removes a #${id} recordatorioProgramacion`;
  }
}

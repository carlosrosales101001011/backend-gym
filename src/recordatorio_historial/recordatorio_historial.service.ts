import { Injectable } from '@nestjs/common';
import { CreateRecordatorioHistorialDto } from './dto/create-recordatorio_historial.dto';
import { UpdateRecordatorioHistorialDto } from './dto/update-recordatorio_historial.dto';

@Injectable()
export class RecordatorioHistorialService {
  create(createRecordatorioHistorialDto: CreateRecordatorioHistorialDto) {
    return 'This action adds a new recordatorioHistorial';
  }

  findAll() {
    return `This action returns all recordatorioHistorial`;
  }

  findOne(id: number) {
    return `This action returns a #${id} recordatorioHistorial`;
  }

  update(id: number, updateRecordatorioHistorialDto: UpdateRecordatorioHistorialDto) {
    return `This action updates a #${id} recordatorioHistorial`;
  }

  remove(id: number) {
    return `This action removes a #${id} recordatorioHistorial`;
  }
}

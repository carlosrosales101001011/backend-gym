import { Injectable } from '@nestjs/common';
import { CreateRecordatorioDestinatarioDto } from './dto/create-recordatorio_destinatario.dto';
import { UpdateRecordatorioDestinatarioDto } from './dto/update-recordatorio_destinatario.dto';

@Injectable()
export class RecordatorioDestinatarioService {
  create(createRecordatorioDestinatarioDto: CreateRecordatorioDestinatarioDto) {
    return 'This action adds a new recordatorioDestinatario';
  }

  findAll() {
    return `This action returns all recordatorioDestinatario`;
  }

  findOne(id: number) {
    return `This action returns a #${id} recordatorioDestinatario`;
  }

  update(id: number, updateRecordatorioDestinatarioDto: UpdateRecordatorioDestinatarioDto) {
    return `This action updates a #${id} recordatorioDestinatario`;
  }

  remove(id: number) {
    return `This action removes a #${id} recordatorioDestinatario`;
  }
}

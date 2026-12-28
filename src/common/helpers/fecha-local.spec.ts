import { plainToInstance } from 'class-transformer';
import { UpdatePersonaDto } from 'src/persona/dto/update-persona.dto';
import { aFechaLocal } from './fecha-local';

describe('aFechaLocal', () => {
  it('"yyyy-MM-dd" queda en ese mismo día, a la medianoche local', () => {
    const fecha = aFechaLocal({ value: '1988-08-23' }) as Date;
    expect([fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate(), fecha.getHours()]).toEqual([1988, 8, 23, 0]);
  });

  it('deja pasar null/undefined y convierte otros textos como antes', () => {
    expect(aFechaLocal({ value: null })).toBeNull();
    expect(aFechaLocal({ value: undefined })).toBeUndefined();
    expect((aFechaLocal({ value: '1988-08-23T12:00:00.000Z' }) as Date).toISOString()).toBe('1988-08-23T12:00:00.000Z');
  });

  it('UpdatePersonaDto (lo que hace el ValidationPipe) guarda el día elegido', () => {
    const dto = plainToInstance(UpdatePersonaDto, { fecha_nacimiento: '1988-08-23' });
    expect(dto.fecha_nacimiento!.getDate()).toBe(23);
  });
});

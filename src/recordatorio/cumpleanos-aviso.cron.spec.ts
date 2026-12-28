import { cumpleanosDelDia, mensajeCumpleanos, tituloCumpleanos } from './cumpleanos-aviso.cron';
import { agruparAvisos, textoGrupo } from './recordatorio-aviso.cron';
import type { Recordatorio } from './entities/recordatorio.entity';

const persona = (nombre: string, fecha_nacimiento: string, tipo: 'CLIENTE' | 'COLABORADOR' = 'CLIENTE') =>
  ({ id_persona: 1, uid: 'x', nombre, tipo, fecha_nacimiento });

describe('cumpleanosDelDia', () => {
  it('encuentra a quien cumple ese día y calcula su edad', () => {
    const r = cumpleanosDelDia([persona('Ana', '1996-12-29'), persona('Luis', '1990-05-01')], new Date(2026, 11, 29));
    expect(r.map((p) => [p.nombre, p.edad])).toEqual([['Ana', 30]]);
  });

  it('29 de febrero: el 28 en años no bisiestos y el 29 en bisiestos', () => {
    const p = [persona('Ana', '2000-02-29')];
    expect(cumpleanosDelDia(p, new Date(2027, 1, 28)).length).toBe(1);
    expect(cumpleanosDelDia(p, new Date(2028, 1, 28)).length).toBe(0);
    expect(cumpleanosDelDia(p, new Date(2028, 1, 29)).length).toBe(1);
  });
});

describe('mensajeCumpleanos', () => {
  it('un solo mensaje con todos los del grupo', () => {
    const cumplen = [{ ...persona('Ana Pérez', '1996-12-29'), edad: 30 }, { ...persona('Juan López', '2001-12-29'), edad: 25 }];
    expect(tituloCumpleanos({ cuando: 'MANANA', tipo: 'CLIENTE' })).toBe('Mañana es cumpleaños de los clientes');
    expect(mensajeCumpleanos({ cuando: 'MANANA', tipo: 'CLIENTE' }, cumplen))
      .toBe('Ana Pérez va a cumplir 30, Juan López va a cumplir 25');
    expect(mensajeCumpleanos({ cuando: 'HOY', tipo: 'COLABORADOR' }, cumplen))
      .toBe('Ana Pérez cumple 30, Juan López cumple 25');
  });
});

describe('agruparAvisos', () => {
  const fecha = new Date(2026, 11, 29, 10, 0);
  const rec = (id: number, id_tipo: number, titulo: string) => ({ id, id_tipo, id_empresa: 1, titulo, descripcion: null } as Recordatorio);

  it('junta los del mismo tipo y hora de cada usuario, sin mezclar los de otros', () => {
    const grupos = agruparAvisos([
      { recordatorio: rec(1, 10, 'Pago A'), fecha, idsUser: [5] },
      { recordatorio: rec(2, 10, 'Pago B'), fecha, idsUser: [5] },
      { recordatorio: rec(3, 10, 'Pago C'), fecha, idsUser: [6] },
      { recordatorio: rec(4, 11, 'Reunión'), fecha, idsUser: [5] },
    ]);
    const resumen = grupos.map((g) => [g.avisos.map((a) => a.recordatorio.id), g.idsUser]);
    expect(resumen).toEqual(expect.arrayContaining([[[1, 2], [5]], [[3], [6]], [[4], [5]]]));
    expect(grupos.length).toBe(3);
  });

  it('un recordatorio con varios destinatarios sigue siendo una sola notificación', () => {
    const grupos = agruparAvisos([{ recordatorio: rec(1, 10, 'Pago A'), fecha, idsUser: [5, 6] }]);
    expect(grupos).toEqual([expect.objectContaining({ idsUser: [5, 6] })]);
  });

  it('texto: uno tal cual; varios en un solo mensaje', () => {
    const [grupo] = agruparAvisos([
      { recordatorio: rec(1, 10, 'Pago A'), fecha, idsUser: [5] },
      { recordatorio: rec(2, 10, 'Pago B'), fecha, idsUser: [5] },
    ]);
    expect(textoGrupo(grupo, 'Pagos')).toEqual({ titulo: '2 recordatorios de Pagos', mensaje: 'Pago A, Pago B' });
  });
});

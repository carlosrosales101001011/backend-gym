import { siguienteFecha } from './recordatorio-aviso.cron';

describe('siguienteFecha', () => {
  const base = new Date(2026, 0, 31, 8, 0);

  it('no repite si es de una vez', () => {
    expect(siguienteFecha(base, 'UNA_VEZ')).toBeNull();
  });

  it('suma un día, una semana, un mes o un año', () => {
    expect(siguienteFecha(base, 'ANUAL')).toEqual(new Date(2027, 0, 31, 8, 0));
    expect(siguienteFecha(base, 'DIARIA')).toEqual(new Date(2026, 1, 1, 8, 0));
    expect(siguienteFecha(base, 'SEMANAL')).toEqual(new Date(2026, 1, 7, 8, 0));
    expect(siguienteFecha(new Date(2026, 2, 15, 8, 0), 'MENSUAL')).toEqual(new Date(2026, 3, 15, 8, 0));
  });
});

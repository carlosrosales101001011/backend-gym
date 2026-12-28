/**
 * Para @Transform de un DTO: "yyyy-MM-dd" (fecha sin hora, ej. un input date) pasa a la medianoche LOCAL de ese día.
 * new Date('1988-08-23') es la medianoche UTC: en Perú (UTC-5) es el 22 a las 19:00 y, como TypeORM guarda con la hora
 * local (useUTC: false), una columna date quedaba con un día menos. Cualquier otro valor se convierte como antes.
 */
export const aFechaLocal = ({ value }: { value: unknown }): unknown => {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [anio, mes, dia] = value.split('-').map(Number);
    return new Date(anio, mes - 1, dia);
  }
  if (value === null || value === undefined || value instanceof Date) return value;
  return new Date(value as string);
};

import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Comprueba una cédula ecuatoriana: 10 dígitos, provincia 01-24 (o 30),
 * tercer dígito menor a 6 y dígito verificador válido (módulo 10).
 * Es la misma regla que aplica el backend en Empleado.esCedulaValida.
 */
export function isValidEcuadorianId(value: string | null | undefined): boolean {
  const id = (value ?? '').trim();
  if (!/^\d{10}$/.test(id)) return false;

  const province = Number(id.slice(0, 2));
  if ((province < 1 || province > 24) && province !== 30) return false;
  if (Number(id[2]) >= 6) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const product = Number(id[i]) * (i % 2 === 0 ? 2 : 1);
    sum += product > 9 ? product - 9 : product;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit === Number(id[9]);
}

/** Validador de formulario: devuelve { cedulaInvalida: true } si la cédula no es válida. */
export const ecuadorianIdValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value as string | null;
  if (!value) return null; // "required" se encarga del campo vacío
  return isValidEcuadorianId(value) ? null : { cedulaInvalida: true };
};

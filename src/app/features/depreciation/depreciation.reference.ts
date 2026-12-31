/**
 * Datos reales de referencia, tomados de fuentes públicas (no inventados).
 * Los precios cambian: `PRICES_CHECKED_ON` indica cuándo se consultaron.
 */

/** Porcentaje máximo anual de depreciación deducible en Ecuador, por tipo de bien. */
export interface LegalRate {
  id: 'inmuebles' | 'equipos' | 'vehiculos' | 'computo';
  nombre: string;
  tasa: number;
  /** Años que tarda en depreciarse con esa tasa (100 / tasa). */
  vidaUtilAnios: number;
}

export interface ReferenceProduct {
  id: string;
  nombre: string;
  marca: string;
  modelo: string;
  /** Código de la categoría que le corresponde en base_datos.sql. */
  categoria: string;
  precio: number;
  /** Lo que dice la página de la tienda sobre el precio publicado. */
  nota: string;
  tasaId: LegalRate['id'];
  tienda: string;
  url: string;
}

/** Reglamento para la Aplicación de la Ley de Régimen Tributario Interno, art. 28, numeral 6, literal a). */
export const LEGAL_RATES_SOURCES = [
  { nombre: 'Derecho Ecuador', url: 'https://derechoecuador.com/depreciaciones-de-activos-fijos/' },
  {
    nombre: 'Texto del reglamento (UCSG)',
    url: 'https://www.ucsg.edu.ec/wp-content/uploads/transparencia/REGLAMENTO-APLICACION-DE-LA-LEY-DE-REGIMEN-TRIBUTARIO-INTERNO.pdf',
  },
] as const;

export const LEGAL_RATES: readonly LegalRate[] = [
  { id: 'computo', nombre: 'Equipos de cómputo y software', tasa: 33, vidaUtilAnios: 3 },
  { id: 'vehiculos', nombre: 'Vehículos y equipos de transporte', tasa: 20, vidaUtilAnios: 5 },
  { id: 'equipos', nombre: 'Instalaciones, maquinarias, equipos y muebles', tasa: 10, vidaUtilAnios: 10 },
  { id: 'inmuebles', nombre: 'Inmuebles, excepto terrenos', tasa: 5, vidaUtilAnios: 20 },
];

export const PRICES_CHECKED_ON = '2026-12-30';

export const REFERENCE_PRODUCTS: readonly ReferenceProduct[] = [
  {
    id: 'latitude-5450', nombre: 'Laptop Dell Latitude 5450', marca: 'Dell', modelo: 'Latitude 5450',
    categoria: 'LAPT', precio: 890, nota: 'Core Ultra 7, 16 GB, 512 GB', tasaId: 'computo',
    tienda: 'Notebook Plaza', url: 'https://notebookplazaec.com/product/laptop-dell-latitude-5450/',
  },
  {
    id: 'thinkbook-14', nombre: 'Laptop Lenovo ThinkBook 14 G7', marca: 'Lenovo', modelo: 'ThinkBook 14 G7 IML',
    categoria: 'LAPT', precio: 720, nota: 'Core Ultra 5, 16 GB, 256 GB', tasaId: 'computo',
    tienda: 'Notebook Plaza', url: 'https://notebookplazaec.com/product/laptop-lenovo-thinkbook-14-g7-iml/',
  },
  {
    id: 'poweredge-t160', nombre: 'Servidor Dell PowerEdge T160', marca: 'Dell', modelo: 'PowerEdge T160',
    categoria: 'SERV', precio: 1375, nota: 'Servidor en torre', tasaId: 'computo',
    tienda: 'Ecuadana', url: 'https://ecuadana.com/producto/t160/',
  },
  {
    id: 'p2425h', nombre: 'Monitor Dell P2425H 24"', marca: 'Dell', modelo: 'P2425H',
    categoria: 'MONI', precio: 359.07, nota: 'Incluye IVA; agotado al consultar', tasaId: 'computo',
    tienda: 'HelpComp', url: 'https://www.helpcompartes.com/dell/3729-5397184821701-monitor-dell-p2425h-24-fhd-1920x1080-a-100hz-ips-vesa-250n-16-7m-incli-gira-alt-rota-1x-dp-1x-hdmi-1x-vga-5x-usb-3-5397184821701.html',
  },
  {
    id: 'epson-l5590', nombre: 'Impresora Epson EcoTank L5590', marca: 'Epson', modelo: 'EcoTank L5590',
    categoria: 'IMPR', precio: 395, nota: 'Incluye IVA; pago por transferencia', tasaId: 'computo',
    tienda: 'MTEC', url: 'https://mtec-ec.com/producto/epson-ecotank-l5590-impresora-multifuncion-wireless-4-en-1/',
  },
  {
    id: 'tl-sg3428', nombre: 'Switch TP-Link TL-SG3428', marca: 'TP-Link', modelo: 'TL-SG3428',
    categoria: 'RED', precio: 170, nota: 'Incluye IVA; agotado al consultar', tasaId: 'computo',
    tienda: 'MTEC', url: 'https://mtec-ec.com/producto/tp-link-tl-sg3428-switch-24-puertos-gigabit-l2-4-sfp/',
  },
  {
    id: 'silla-fidenas', nombre: 'Silla ejecutiva ergonómica Fidenas', marca: 'Deco Art', modelo: 'Fidenas',
    categoria: 'MOBI', precio: 140, nota: 'Incluye IVA; pago de contado', tasaId: 'equipos',
    tienda: 'Deco Art', url: 'https://www.decoart.com.ec/product-page/silla-ergon%C3%B3mica-fidenas',
  },
  {
    id: 'groove-ltz', nombre: 'Chevrolet Groove LTZ 2027', marca: 'Chevrolet', modelo: 'Groove LTZ',
    categoria: 'VEHI', precio: 19799, nota: 'Vehículo 0 km', tasaId: 'vehiculos',
    tienda: 'Auto Siglo', url: 'https://www.autosiglo.com.ec/vehiculo/1992474',
  },
];

export interface Scenario {
  /** Goes into the file name; lowercase, no spaces. */
  id: string;
  name: string;
  instructions: string;
  /** Six sevens the person is asked to do; null when it is up to them. */
  target: number | null;
}

/** What to record. The negative ones (target 0) teach the counter what is NOT a six seven. */
export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'normal',
    name: 'Normal',
    instructions: 'De frente a la cámara, haz 20 six sevens a tu velocidad normal.',
    target: 20,
  },
  {
    id: 'lenta',
    name: 'Lenta',
    instructions: 'De frente, haz 20 six sevens despacio.',
    target: 20,
  },
  {
    id: 'rapida',
    name: 'Rápida',
    instructions: 'De frente, haz 20 six sevens lo más rápido que puedas sin perder la cuenta.',
    target: 20,
  },
  {
    id: 'tres-cuartos',
    name: 'Girado',
    instructions: 'Gira el cuerpo unos 45° (de tres cuartos, no de perfil) y haz 20 six sevens.',
    target: 20,
  },
  {
    id: 'brazos-rectos',
    name: 'Brazos rectos (no cuenta)',
    instructions:
      'Sube y baja los brazos alternando, pero con los codos estirados, unas 20 veces. ' +
      'Esto NO es un six seven: el conteo correcto es 0.',
    target: 0,
  },
  {
    id: 'estiramientos',
    name: 'Moverse sin six seven (no cuenta)',
    instructions:
      'Durante unos 20 segundos estírate, saluda, rásquate la cabeza o mueve los brazos ' +
      'como quieras, sin hacer six sevens. El conteo correcto es 0.',
    target: 0,
  },
  {
    id: 'libre',
    name: 'Libre',
    instructions:
      'Haz six sevens como quieras: con pausas, cambiando de velocidad… ' +
      'Cuenta cuántos hiciste para escribirlo al terminar.',
    target: null,
  },
];

export function findScenario(id: string): Scenario {
  return SCENARIOS.find((scenario) => scenario.id === id) ?? SCENARIOS[0]!;
}

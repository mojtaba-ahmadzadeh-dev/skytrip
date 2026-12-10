export function toMinorUnits(value: string | number): bigint {
  const [integerPart, decimalPart = ''] = String(value).split('.');
  const normalizedDecimal = decimalPart.padEnd(2, '0').slice(0, 2);

  return BigInt(integerPart) * 100n + BigInt(normalizedDecimal || '0');
}

export function formatMinorUnits(value: bigint): string {
  const integerPart = value / 100n;
  const decimalPart = String(value % 100n).padStart(2, '0');

  return `${integerPart}.${decimalPart}`;
}

export function parseDecimalToMinorUnits(value: string): bigint {
  const normalizedValue = String(value).trim();
  const match = normalizedValue.match(/^(\d+)(?:\.(\d{1,2}))?$/);

  if (!match) {
    throw new Error('Invalid monetary amount.');
  }

  const integerPart = BigInt(match[1]);
  const decimalPart = BigInt((match[2] ?? '').padEnd(2, '0'));

  return integerPart * 100n + decimalPart;
}

export function parseWholeRial(value: string): bigint {
  const minorUnits = parseDecimalToMinorUnits(value);

  if (minorUnits <= 0n || minorUnits % 100n !== 0n) {
    throw new Error('Refund amount must be a positive whole rial amount.');
  }

  return minorUnits / 100n;
}


export function isValidIranianSheba(sheba: string): boolean {
  if (!/^IR\d{24}$/.test(sheba)) {
    return false;
  }

  const rearranged = `${sheba.slice(4)}${sheba.slice(0, 4)}`;

  const numericIban = rearranged.replace(/[A-Z]/g, (char) =>
    String(char.charCodeAt(0) - 55),
  );

  return BigInt(numericIban) % 97n === 1n;
}

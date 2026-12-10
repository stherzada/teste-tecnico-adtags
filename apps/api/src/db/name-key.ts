export function nameKey(name: string) {
  return name.normalize('NFC').toLocaleLowerCase('pt-BR');
}

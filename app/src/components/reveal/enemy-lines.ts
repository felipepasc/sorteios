const LINES = [
    "Você vai infernizar {name}",
    "Sua vítima: {name}",
    "Prepare o pior presente para {name}",
    "{name} não perde por esperar",
    "O azar de {name} é você",
];

function hashOf(text: string): number {
    let hash = 0;

    for (const char of text) {
        hash = (hash * 31 + char.charCodeAt(0)) % LINES.length;
    }

    return hash;
}

/** A frase é sorteada por sala e pessoa, então voltar à tela mostra a mesma. */
export function enemyLine(seed: string, name: string): string {
    const line = LINES[hashOf(seed)] ?? LINES[0] ?? "";

    return line.replace("{name}", () => name);
}

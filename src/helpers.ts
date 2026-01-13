export function parsePoint(text: string): number[] {
    return text.trim().split(/\s+/).map(Number);
}

export function splitGroups(text: string): string[] {
    const result: string[] = [];
    let level = 0;
    let current = '';

    for (const c of text) {
        if (c === '(') {
            if (level++ > 0) current += c;
        } else if (c === ')') {
            if (--level > 0) current += c;
            else {
                result.push(current);
                current = '';
            }
        } else if (level > 0) {
            current += c;
        }
    }
    return result;
}

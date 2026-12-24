import { wholeNumberError } from './numbers';

// The settings an action takes, as the service describes them: `{ name, kind, description, required,
// defaultValue, choices, min, max }`, its kind being TEXT, NUMBER or CHOICE

/** Its name in words: `expectedStatus` to "Expected status". */
export function labelOf({ name }) {
    if (name === 'url') {
        return 'URL';
    }
    const words = name.replace(/[A-Z]/g, capital => ` ${capital.toLowerCase()}`);
    return words[0].toUpperCase() + words.slice(1);
}

/** The settings in rows: text has one to itself, and two short ones that follow each other share. */
export function rowsOf(definitions) {
    const rows = [];
    for (const each of definitions) {
        const last = rows.at(-1);
        const shares = last?.length === 1 && last[0].kind !== 'TEXT' && each.kind !== 'TEXT';
        shares ? last.push(each) : rows.push([each]);
    }
    return rows;
}

/** A value for each setting: the one given, even if it's empty, or its default. */
export function valuesWithDefaults(definitions, given) {
    return Object.fromEntries(definitions.map(({ name, defaultValue }) => [name, name in given ? given[name] : defaultValue]));
}

/** What's wrong with one, in the service's own limits, or undefined when nothing is. */
export function valueError({ kind, required, min, max }, value) {
    if (kind === 'NUMBER') {
        return wholeNumberError(value, min, max);
    }
    if (required && !value) {
        return 'Required';
    }
    return kind === 'TEXT' && (value ?? '').length > max ? `At most ${max.toLocaleString()} characters` : undefined;
}

/** The values to send: numbers as numbers, though a field holds text. */
export function valuesToSend(definitions, values) {
    return Object.fromEntries(definitions.map(({ name, kind }) => [name, kind === 'NUMBER' ? Number(values[name]) : values[name] ?? '']));
}

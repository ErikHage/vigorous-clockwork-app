/** What's wrong with a typed whole number, or undefined when nothing is. */
export function wholeNumberError(value, min, max) {
    const number = Number(value);
    return value !== '' && value !== null && value !== undefined && Number.isInteger(number) && number >= min && number <= max
        ? undefined : `A whole number from ${min} to ${max}`;
}

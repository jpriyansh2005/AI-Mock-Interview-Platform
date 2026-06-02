/**
 * cn — Classname utility helper.
 * Merges class strings, filtering out falsy values.
 *
 * Usage: cn('base-class', condition && 'conditional-class', className)
 *
 * @param {...(string|boolean|null|undefined)} classes
 * @returns {string}
 */
const cn = (...classes) => classes.filter(Boolean).join(' ');

export default cn;

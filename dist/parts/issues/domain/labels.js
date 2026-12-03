export const labelName = (family, value) => `${family}:${value}`;
/** Every label family, the kind family first with one value per kind. */
export function allFamilies(config) {
    const values = config.kinds.map((k) => ({ value: k.id, about: k.about }));
    return [{ ...config.kindFamily, count: "one", values }, ...config.families];
}
/** Every label the config defines, with its color and description. */
export const allLabels = (config) => allFamilies(config).flatMap((f) => f.values.map((v) => ({ name: labelName(f.name, v.value), color: f.color, about: v.about })));
/** The kind an issue's labels name, or null when they name none or several. */
export function kindOf(labels, config) {
    const named = config.kinds.filter((k) => labels.includes(labelName(config.kindFamily.name, k.id)));
    return named.length === 1 ? named[0] : null;
}
/** Is this label protected: named in `protectedLabels`, or starting with what comes before a name's ending `*`? */
export const isProtected = (label, config) => (config.protectedLabels ?? []).some((p) => (p.endsWith("*") ? label.startsWith(p.slice(0, -1)) : label === p));

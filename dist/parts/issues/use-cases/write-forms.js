import { generatedForms } from "../domain/forms.js";
export function writeForms(config, files) {
    const lines = generatedForms(config).map((g) => {
        const same = files.read(g.path) === g.text;
        if (!same)
            files.write(g.path, g.text);
        return `${same ? "unchanged" : "wrote"} ${g.path}`;
    });
    return { ok: true, lines };
}

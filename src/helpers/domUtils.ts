export interface JavascriptDeclaration {
    type: string;
    name: string;
    value: string;
}

const DECLARATION_REGEX = /(const|let|var)\s+(\w+)\s*=\s*(.+|\n+?)\s*(?=(?:^|\s+)(const|let|var)\s+|$)/g;

export function getJavascriptDeclarationByName(
    name: string,
    elements: Element[] | NodeList,
): JavascriptDeclaration | undefined {
    return getJavascriptDeclarationsFromElement(elements).find((declaration: JavascriptDeclaration) => {
        return declaration.name === name;
    });
}

function getJavascriptDeclarationsFromElement(elements: Element[] | NodeList): JavascriptDeclaration[] {
    const declarations: JavascriptDeclaration[] = [];
    let match;

    elements.forEach((element) => {
        while ((match = DECLARATION_REGEX.exec(element.textContent)) !== null) {
            declarations.push({
                type: match[1].trim(),
                name: match[2].trim(),
                value: match[3].trim().replace(/;+\s*$/, ''),
            });
        }
    });

    return declarations;
}

/**
 * Safely parses the first JSON object/array found in a string.
 *
 * This is useful for pages that embed JSON in surrounding text or script content.
 * Returns `null` when no valid JSON fragment can be extracted or parsing fails.
 *
 * @param str The string that may contain JSON.
 * @returns The parsed JSON value, or `null` on failure.
 */
export function parseJSON(str: string): any | null {
    try {
        const jsonString = extractJSON(str);
        if (jsonString === null) {
            return null;
        }

        return JSON.parse(jsonString);
    } catch (e) {
        console.warn('Failed to parse JSON:', e);
        return null;
    }
}

/**
 * Extracts the first balanced JSON object/array substring from a larger string.
 *
 * The scanner is quote-aware (supports escaped quotes inside strings) and ignores
 * bracket-like characters that appear inside JSON string literals.
 *
 * Limitations:
 * - Only the first JSON object or array is extracted. Subsequent JSON fragments are ignored
 * - If the input contains unbalanced brackets or malformed JSON, the function may return `null`
 *
 * @param str The source string that may contain a JSON object/array.
 * @returns The extracted JSON substring, or `null` if no balanced JSON is found.
 */
function extractJSON(str: string): string | null {
    const stack: string[] = []; // Stack to track expected closing brackets
    let inString = false; // Flag to track if we're inside a JSON string literal
    let escape = false; // Flag to track if the previous character was a backslash (for escaping)

    for (let i = 0; i < str.length; i++) {
        const char = str[i];

        if (inString) {
            if (escape) {
                escape = false;
            } else if (char === '\\') {
                escape = true;
            } else if (char === '"') {
                inString = false;
            }

            continue;
        }

        if (char === '"') {
            inString = true;
            continue;
        }

        if (char === '{') {
            stack.push('}');
            continue;
        }

        if (char === '[') {
            stack.push(']');
            continue;
        }

        if (char === '}' || char === ']') {
            const expected = stack.pop();
            if (expected === undefined || expected !== char) {
                return null;
            }

            if (stack.length === 0) {
                return str.slice(0, i + 1);
            }
        }
    }

    return null;
}

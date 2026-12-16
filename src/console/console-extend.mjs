// The CLI owns its output. Importing it must not change the global console.
export const interactive = Boolean(process.stdout.isTTY && process.env.TERM !== 'dumb');
const width = () => process.stdout.columns || 80;

function paint(code, text, stream = process.stdout) {
    if (!interactive || !stream.isTTY || process.env.NO_COLOR || process.env.FORCE_COLOR === '0' || !stream.hasColors?.()) {
        return text;
    }
    return `\x1b[${code}m${text}\x1b[0m`;
}

// Shop data, filenames and server messages can contain terminal control characters.
function clean(value) {
    return String(value).replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, ' ').trim();
}

export function header(version) {
    if (!interactive) return;
    const product = width() >= 44 ? '  ·  Storefront CLI' : '';
    console.log(`\n  ${paint('1;36', '◆  Selldone')}${product}  ${paint('2', 'v' + version)}`);
    console.log(paint('2', '  ' + '─'.repeat(Math.max(0, Math.min(54, width() - 4)))));
}

export function choice(value, icon, label, description) {
    const title = interactive ? `${icon}  ${label}` : label;
    const name = description && width() >= 56
        ? title.padEnd(16) + paint('2', description)
        : title;
    return {value, name, short: label};
}

export const question = interactive ? paint('1;36', '  ?') : '?';

export function step(number, title) {
    const counter = interactive ? paint('36', `${number}/4 ─`) : `[${number}/4]`;
    console.log(interactive ? `\n  ${counter}  ${paint('1', title)}` : `${counter} ${title}`);
}

export function field(label, value) {
    const text = clean(value ?? (interactive ? '—' : '-'));
    if (!interactive) return console.log(`  ${label}: ${text}`);
    const rail = paint('2', '   │  ');
    const compact = width() < 20 + text.length;
    const key = paint('2', compact ? label : label.padEnd(12));
    console.log(`${rail}${key}${compact ? '\n' + rail : ''}${text}`);
}

export function info(message) {
    console.log((interactive ? paint('36', '  →  ') : '') + clean(message));
}

export function link(url) {
    console.log((interactive ? '     ' : '') + paint('4', clean(url)));
}

export function success(message) {
    console.log((interactive ? paint('1;32', '  ✓  ') : 'OK  ') + clean(message));
}

export function failure(title, reason) {
    const prefix = interactive && process.stderr.isTTY ? paint('1;31', '  ×  ', process.stderr) : 'Error: ';
    console.error(prefix + clean(title));
    if (reason) console.error('     ' + clean(reason));
}

export function sizeLabel(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KiB`;
    return `${(bytes / 1024 ** 2).toFixed(1)} MiB`;
}

export function uploadProgress(file, total) {
    const stream = process.stderr;
    if (!interactive || !stream.isTTY || stream.columns < 20) return;

    let sent = 0;
    let last = -1;
    function draw(percent) {
        if (percent === last) return;
        last = percent;
        const size = Math.max(0, Math.min(42, (stream.columns || 80) - 14));
        const filled = Math.floor(size * percent / 100);
        const bar = paint('36', '█'.repeat(filled), stream) + paint('2', '░'.repeat(size - filled), stream);
        stream.write(`\r     ${bar}  ${String(percent).padStart(3)}%`);
    }
    function update(chunk) {
        sent += chunk.length;
        draw(Math.min(100, Math.floor(100 * sent / total)));
    }
    draw(0);
    file.on('data', update);
    return () => {
        file.off('data', update);
        stream.write('\n');
    };
}

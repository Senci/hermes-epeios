/** Line diff in unified style. One side is always a short template, so the simple quadratic method is enough. */
export function changes(before, after) {
	const a = before.split('\n');
	const b = after.split('\n');
	const common = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
	for (let i = a.length - 1; i >= 0; i -= 1) {
		for (let j = b.length - 1; j >= 0; j -= 1) {
			common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
		}
	}
	const result = [];
	let i = 0;
	let j = 0;
	while (i < a.length || j < b.length) {
		if (i < a.length && j < b.length && a[i] === b[j]) {
			result.push([' ', a[i]]);
			i += 1;
			j += 1;
		} else if (i < a.length && (j === b.length || common[i + 1][j] >= common[i][j + 1])) {
			result.push(['-', a[i]]);
			i += 1;
		} else {
			result.push(['+', b[j]]);
			j += 1;
		}
	}
	return result;
}

export function diff(before, after, context = 2) {
	const lines = changes(before, after);
	const near = (index) => lines.slice(Math.max(0, index - context), index + context + 1).some(([sign]) => sign !== ' ');
	const output = [];
	lines.forEach(([sign, text], index) => {
		if (near(index)) output.push(`${sign} ${text}`.trimEnd());
		else if (output.length && output.at(-1) !== '...') output.push('...');
	});
	if (output.at(-1) === '...') output.pop();
	return output.join('\n');
}

/** Whether `current` already contains the step from `before` to `after`, whatever else was edited in it. */
export function isApplied(current, before, after) {
	const present = new Set(current.split('\n').map((line) => line.trim()));
	const kept = new Set(after.split('\n').map((line) => line.trim()));
	return changes(before, after).every(([sign, text]) => {
		const line = text.trim();
		if (!line || sign === ' ') return true;
		return sign === '+' ? present.has(line) : !present.has(line) || kept.has(line);
	});
}

/* Shared between the browser and the dependency-free Node tests. */
const JsonTools = (() => {
  'use strict';
  const limit = 1024 * 1024;
  const bytes = text => new TextEncoder().encode(text).length;
  const location = (text, offset) => {
    const prefix = text.slice(0, offset);
    return { line: prefix.split('\n').length, column: offset - prefix.lastIndexOf('\n') };
  };

  function pathFor(base, field) {
    if (typeof field === 'number') return base + '[' + field + ']';
    return /^[a-zA-Z_$][\w$]*$/.test(field) ? base + '.' + field : base + '[' + JSON.stringify(field) + ']';
  }

  // Keep the spelling and offsets of every value. A normal JSON.parse would first
  // round large integers and silently discard all but the last duplicate key.
  function parse(text) {
    let pos = 0;
    let count = 0;
    const token = /"(?:[^\x00-\x1f"\\]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*"|true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
    const whitespace = /[ \t\r\n]*/y;
    function fail(en, ru, at = pos) {
      const error = new SyntaxError(en);
      Object.assign(error, { en, ru, at, ...location(text, at) });
      throw error;
    }
    function skip() {
      whitespace.lastIndex = pos;
      whitespace.exec(text);
      pos = whitespace.lastIndex;
    }
    function literal() {
      token.lastIndex = pos;
      const match = token.exec(text);
      if (!match) fail('Expected a JSON value or a complete string.', 'Ожидалось значение JSON или законченная строка.');
      pos = token.lastIndex;
      return match[0];
    }
    function read(depth) {
      skip();
      if (depth > 80 || ++count > 40000) fail('Limit: 80 levels or 40,000 values.', 'Лимит: 80 уровней или 40 000 значений.');
      const start = pos;
      const opening = text[pos];
      if (opening !== '{' && opening !== '[') {
        const raw = literal();
        const value = JSON.parse(raw);
        return { kind: value === null ? 'null' : typeof value, value, raw, start, end: pos };
      }
      const isObject = opening === '{';
      const closing = isObject ? '}' : ']';
      const members = new Map();
      pos++;
      skip();
      if (text[pos] !== closing) {
        while (true) {
          let key = members.size;
          if (isObject) {
            if (text[pos] !== '"') fail('Expected a quoted property name.', 'Ожидалось имя поля в двойных кавычках.');
            const keyStart = pos;
            key = JSON.parse(literal());
            if (key.length > 512) fail('Property name exceeds 512 characters.', 'Имя поля длиннее 512 символов.', keyStart);
            if (members.has(key)) fail('Duplicate field ' + JSON.stringify(key), 'Поле повторяется: ' + JSON.stringify(key), keyStart);
            skip();
            if (text[pos] !== ':') fail('Expected a colon after the property name.', 'После имени поля нужно двоеточие.');
            pos++;
          }
          members.set(key, read(depth + 1));
          skip();
          if (text[pos] === closing) break;
          if (text[pos] !== ',') fail('Expected a comma or ' + closing, 'Ожидалась запятая или ' + closing);
          pos++;
          skip();
          if (text[pos] === closing) fail('Remove the trailing comma.', 'Уберите последнюю запятую.');
        }
      }
      pos++;
      return { kind: isObject ? 'object' : 'array', members, start, end: pos };
    }
    if (bytes(text) > limit) fail('The limit is 1 MiB per document.', 'Лимит — 1 МиБ на документ.');
    const root = read(0);
    skip();
    if (pos !== text.length) fail('Unexpected content after the JSON value.', 'Лишние символы после значения JSON.');
    return root;
  }

  function pretty(node, indent = '') {
    if (!node.members) return node.raw;
    const object = node.kind === 'object';
    const [left, right] = object ? ['{', '}'] : ['[', ']'];
    if (!node.members.size) return left + right;
    const next = indent + '  ';
    const lines = [];
    for (const [key, child] of node.members) {
      const name = object ? JSON.stringify(key) + ': ' : '';
      lines.push(next + name + pretty(child, next));
    }
    return left + '\n' + lines.join(',\n') + '\n' + indent + right;
  }

  // Exact decimal equivalence, including differently formatted exponents.
  function decimal(raw) {
    const [mantissa, exponent = '0'] = raw.split(/[eE]/);
    const [whole, fraction = ''] = mantissa.replace('-', '').split('.');
    const digits = (whole + fraction).replace(/^0+/, '');
    if (!digits) return '0';
    if (exponent.length > 20) return raw;
    const significant = digits.replace(/0+$/, '');
    const power = BigInt(exponent) + BigInt(digits.length - significant.length - fraction.length);
    return (raw.startsWith('-') ? '-' : '') + significant + 'e' + power;
  }

  function compare(a, b) {
    const changes = [];
    let total = 0;
    function walk(left, right, path) {
      if (left && right && left.kind === right.kind) {
        if (left.members) {
          const keys = new Set([...left.members.keys(), ...right.members.keys()]);
          for (const key of keys) walk(left.members.get(key), right.members.get(key), pathFor(path, key));
          return;
        }
        if (left.kind === 'number' ? decimal(left.raw) === decimal(right.raw) : left.value === right.value) return;
      }
      total++;
      if (changes.length === 500) return;
      let kind = 'changed';
      if (!left) kind = 'added';
      else if (!right) kind = 'removed';
      else if (left.kind !== right.kind) kind = 'type';
      changes.push({ path, kind, left, right });
    }
    walk(a, b, '$');
    return { changes, total };
  }
  return { parse, pretty, compare, pathFor, location, bytes, limit };
})();
if (typeof module !== 'undefined') module.exports = JsonTools;

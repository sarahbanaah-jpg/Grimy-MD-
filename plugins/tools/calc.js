import { create, all } from 'mathjs';

const math = create(all, { number: 'number' });
// Only names that do NOT break mathjs' own evaluate() may be overridden.
// (`import` is the dangerous one: it can load arbitrary code/modules.)
const BLOCKED = ['import', 'createUnit', 'help', 'doc'];
const DANGEROUS_RE = /\b(import|createUnit)\s*[("]/;
const blocked = () => {
  throw new Error('That function is not allowed here.');
};
math.import(Object.fromEntries(BLOCKED.map((name) => [name, blocked])), { override: true });

export function calculate(input) {
  if (!input) throw new Error('Nothing to calculate.');
  if (input.length > 300) throw new Error('Expression too long (max 300 characters).');
  if (DANGEROUS_RE.test(input)) throw new Error('That function is not allowed here.');
  const expr = input
    .replace(/^\s*=\s*/, '')
    .replace(/(?<=\d),(?=\d)/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/(\d+(?:\.\d+)?)\s*%\s*of\s+/gi, '($1/100)*');
  const value = math.evaluate(expr, {});
  if (value === undefined || value === null) throw new Error('That expression has no result.');
  if (typeof value === 'function') throw new Error('That expression is a function, not a value.');
  if (typeof value === 'object' && value.constructor?.name === 'Matrix') throw new Error('Matrices are not supported.');
  return { expr, value, text: math.format(value, { precision: 12 }) };
}

export default {
  name: 'calc',
  aliases: ['math', 'calculate'],
  category: 'tools',
  description: 'Evaluate a math expression.',
  usage: '{p}calc 2+2*5, sqrt(144), 15% of 80, sin(pi/2)',
  async run(ctx) {
    const input = ctx.text || ctx.quoted?.text;
    if (!input) return ctx.reply(`🧮 Usage: *${ctx.prefix}calc 2+2*5*`);
    let result;
    try {
      result = calculate(input);
    } catch (err) {
      return ctx.reply(`🧮 I could not calculate that: _${err.message}_`);
    }
    await ctx.reply(`🧮 \`${result.expr.replace(/`/g, '')}\` = *${result.text}*`);
  },
};

/**
 * A small syntax highlighter for the code frames (components/CodeTabs.tsx), covering the languages the site's examples
 * use: bash, python, javascript and json. Each language is an ordered list of rules; at each position the first rule that matches
 * makes a token, and anything no rule matches is plain text. The token kinds follow VS Code's scopes, and
 * reference.css colours them like its Light+ and Dark+ themes. Other languages come back as one plain token.
 */

export type TokenKind =
  'plain' | 'comment' | 'string' | 'number' | 'keyword' | 'control' | 'function' | 'type' | 'variable' | 'key'

export type Token = { kind: TokenKind; text: string }

type Rule = [TokenKind, RegExp]

const PYTHON: Rule[] = [
  ['comment', /#[^\n]*/y],
  ['string', /[rbfRBF]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/y],
  ['function', /@\w+/y],
  ['number', /\b\d[\d_]*(?:\.\d+)?\b/y],
  [
    'control',
    /\b(?:import|from|return|for|while|if|elif|else|try|except|finally|raise|break|continue|with|as|await|yield|pass)\b/y,
  ],
  ['keyword', /\b(?:def|class|async|lambda|in|not|and|or|is|None|True|False|global|nonlocal)\b/y],
  ['type', /(?<=\bclass\s+)\w+/y],
  ['function', /(?<=\bdef\s+)\w+/y],
  ['type', /\b(?:str|int|float|bool|list|dict|tuple|set|bytes|object)\b/y],
  ['type', /\b[A-Z]\w*/y],
  ['function', /\b[A-Za-z_]\w*(?=\()/y],
  ['variable', /\b[A-Za-z_]\w*/y],
]

const BASH_VARIABLE = /\$(?:\{\w+\}|\w+)/
const BASH: Rule[] = [
  ['comment', /(?<=^|\s)#[^\n]*/y],
  ['string', /'[^']*'/y],
  ['string', /"(?:[^"\\]|\\.)*"/y],
  ['variable', new RegExp(BASH_VARIABLE.source, 'y')],
  // The first word of a command: at the start of the text, or of a line that does not continue the one before.
  ['function', /(?<=^|[^\\]\n)[A-Za-z_][\w.-]*/y],
]

const JAVASCRIPT: Rule[] = [
  ['comment', /\/\/[^\n]*/y],
  ['string', /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/y],
  ['number', /\b\d[\d_]*(?:\.\d+)?\b/y],
  ['control', /\b(?:await|import|export|from|return|for|while|if|else|try|catch|finally|throw)\b/y],
  ['keyword', /\b(?:const|let|function|async|new|class|true|false|null|undefined)\b/y],
  ['key', /\b[A-Za-z_$][\w$]*(?=\s*:)/y],
  ['function', /\b[A-Za-z_$][\w$]*(?=\()/y],
  ['variable', /\b[A-Za-z_$][\w$]*/y],
]

const JSON_RULES: Rule[] = [
  ['key', /"(?:[^"\\\n]|\\.)*"(?=\s*:)/y],
  ['string', /"(?:[^"\\\n]|\\.)*"/y],
  ['number', /-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/y],
  ['keyword', /\b(?:true|false|null)\b/y],
]

const LANGUAGES: Record<string, Rule[]> = { python: PYTHON, py: PYTHON, bash: BASH, sh: BASH, shell: BASH, javascript: JAVASCRIPT, json: JSON_RULES }

/** Adds a token, joining it to the one before when both are the same kind. */
function push(tokens: Token[], kind: TokenKind, text: string) {
  const last = tokens[tokens.length - 1]
  if (last && last.kind === kind) last.text += text
  else tokens.push({ kind, text })
}

/** A double-quoted bash string, with the variables inside it picked out as they are in VS Code. */
function bashString(tokens: Token[], text: string) {
  let rest = text
  let match: RegExpExecArray | null
  while ((match = BASH_VARIABLE.exec(rest))) {
    push(tokens, 'string', rest.slice(0, match.index))
    push(tokens, 'variable', match[0])
    rest = rest.slice(match.index + match[0].length)
  }
  push(tokens, 'string', rest)
}

export function highlight(code: string, lang: string): Token[] {
  const rules = LANGUAGES[lang.toLowerCase()]
  if (!rules) return [{ kind: 'plain', text: code }]
  const tokens: Token[] = []
  let i = 0
  while (i < code.length) {
    let matched = false
    for (const [kind, pattern] of rules) {
      pattern.lastIndex = i
      const match = pattern.exec(code)
      if (!match || !match[0]) continue
      if (rules === BASH && kind === 'string' && match[0].startsWith('"')) bashString(tokens, match[0])
      else push(tokens, kind, match[0])
      i += match[0].length
      matched = true
      break
    }
    if (!matched) push(tokens, 'plain', code[i++])
  }
  return tokens.filter((token) => token.text)
}

/** Splits tokens into lines, cutting tokens that span a line break (a multi-line string, say). */
export function toLines(tokens: Token[]): Token[][] {
  const lines: Token[][] = [[]]
  for (const token of tokens) {
    token.text.split('\n').forEach((part, i) => {
      if (i > 0) lines.push([])
      if (part) lines[lines.length - 1].push({ kind: token.kind, text: part })
    })
  }
  return lines
}

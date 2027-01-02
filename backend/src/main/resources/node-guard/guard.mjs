// Nạp trước mọi lệnh node của app (NODE_OPTIONS=--import, xem NodeGuard.java) và mọi tiến trình node con.
// File .mjs trong phần Claude được ghi (plan, spec) chỉ được là DỮ LIỆU: phân tích bằng bộ phân tích cú pháp thật, rồi chạy bản in lại từ cây cú pháp
// thay cho chữ gốc. Không có đường ra ngoài: không import, không tên toàn cục, không truy cập thuộc tính, chỉ gọi được hàm mũi tên khai báo ngay trong file.
import fs, { existsSync, readFileSync, realpathSync } from 'node:fs'
import { createRequire, registerHooks, syncBuiltinESMExports } from 'node:module'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const { parse } = createRequire(import.meta.url)('./babel-parser.cjs')

const there = (f) => { try { return existsSync(f) } catch { return false } } // ngoài phần được đọc (--permission)
/** gốc engine app truyền vào (lệnh Claude gọi) */
const given = new URL(import.meta.url).searchParams.get('root')
const GIVEN = given ? realpathSync.native(given) : ''

/** Mọi gốc engine có thể có của file: gốc app truyền vào và MỌI thư mục cha có file đánh dấu. Thừa gốc giả (Claude đặt, hay thư mục ngoài engine) chỉ làm rào chặt thêm. */
function engineRoots(file) {
  const roots = GIVEN ? [GIVEN] : []
  for (let d = dirname(file); dirname(d) !== d; d = dirname(d)) if (there(join(d, 'run-pipeline.mjs')) || there(join(d, 'config', 'routes.json'))) roots.push(d)
  return roots
}

// mkdir -p trên thư mục ĐÃ CÓ là không làm gì, nhưng --permission vẫn từ chối khi thư mục đó không được ghi (pipeline.mjs làm vậy với thư mục phim)
if (process.permission) {
  const mkdir = fs.mkdirSync
  fs.mkdirSync = (p, o) => {
    if (o?.recursive) try { if (fs.statSync(p).isDirectory()) return undefined } catch { /* chưa có: để Node quyết */ }
    return mkdir(p, o)
  }
  syncBuiltinESMExports()
}

const sameAs = (bytes, original) => { try { return bytes.equals(readFileSync(original)) } catch { return false } }

/** file trong vùng phim (không phải mã engine); bytes = nội dung sẽ được nạp */
const authored = (file, bytes) => engineRoots(file).some((root) => {
  const rel = relative(root, file).replaceAll('\\', '/')
  if (!/^(work|films|inbox|output|input-[^/]+|production-[^/]+)\//i.test(rel)) return false
  const engineCopy = rel.match(/^work\/[^/]+\/(production\/.+)$/i) // app chép mã engine vào bản sao của thợ (PipelineService.authorCopy): phải giống hệt bản gốc
  if (engineCopy) return !sameAs(bytes, join(root, engineCopy[1]))
  return !/^(work\/[^/]+\/)?production-[^/]+\/tools\/(?!spec-(characters|locations|props)\.mjs$)/i.test(rel) // tools/: Claude không ghi được (AgentRules)
})

export function dataOnly(source, file) {
  const ast = parse(source, { sourceType: 'module', createParenthesizedExpressions: false })
  const bad = (n, what) => { throw new SyntaxError(`${file}:${n.loc.start.line}: this file may only contain data (strings, numbers, arrays, objects, consts and the local helper arrows of the template) — not allowed: ${what}`) }
  const consts = new Map() // tên → có phải hàm mũi tên không
  const many = (l, scope) => l.map((n) => expr(n, scope)).join(', ')
  function expr(n, scope) {
    switch (n?.type) {
      case 'StringLiteral': return JSON.stringify(n.value)
      case 'NumericLiteral': case 'BooleanLiteral': return String(n.value)
      case 'NullLiteral': return 'null'
      case 'TemplateLiteral': return '`' + n.quasis.map((q, i) => q.value.cooked.replace(/[\\`$]/g, '\\$&') + (n.expressions[i] ? '${' + expr(n.expressions[i], scope) + '}' : '')).join('') + '`'
      case 'ArrayExpression': return '[' + n.elements.map((e) => (e ? expr(e, scope) : bad(n, 'an empty array slot'))).join(', ') + ']'
      case 'SpreadElement': return '...' + expr(n.argument, scope)
      case 'ObjectExpression': return '({' + n.properties.map((p) => {
        if (p.type === 'SpreadElement') return expr(p, scope)
        if (p.type !== 'ObjectProperty' || p.computed) bad(p, 'a method, getter or computed key')
        const key = p.key.type === 'Identifier' ? p.key.name : p.key.type === 'StringLiteral' || p.key.type === 'NumericLiteral' ? String(p.key.value) : bad(p, 'this kind of key')
        if (key === '__proto__' || (key === 'then' && !/Literal$/.test(p.value.type))) bad(p, key)
        return JSON.stringify(key) + ': ' + expr(p.value, scope)
      }).join(', ') + '})'
      case 'Identifier':
        if (n.name === 'undefined') return 'undefined'
        return scope.has(n.name) || consts.has(n.name) ? n.name : bad(n, `the name ${n.name}`)
      case 'UnaryExpression': return ['-', '+', '!'].includes(n.operator) ? `(${n.operator} ${expr(n.argument, scope)})` : bad(n, n.operator)
      case 'BinaryExpression': return ['+', '-', '*', '/', '%', '===', '!==', '<', '>', '<=', '>='].includes(n.operator) ? `(${expr(n.left, scope)} ${n.operator} ${expr(n.right, scope)})` : bad(n, n.operator)
      case 'LogicalExpression': return `(${expr(n.left, scope)} ${n.operator} ${expr(n.right, scope)})`
      case 'ConditionalExpression': return `(${expr(n.test, scope)} ? ${expr(n.consequent, scope)} : ${expr(n.alternate, scope)})`
      case 'ArrowFunctionExpression': {
        if (n.async || n.body.type === 'BlockStatement') bad(n, 'a function with a body')
        const inner = new Set(scope)
        const ps = n.params.map((p) => {
          const id = p.type === 'AssignmentPattern' ? p.left : p
          if (id.type !== 'Identifier') bad(p, 'a destructured or rest parameter')
          const s = p.type === 'AssignmentPattern' ? `${id.name} = ${expr(p.right, inner)}` : id.name
          inner.add(id.name)
          return s
        })
        return `((${ps.join(', ')}) => ${expr(n.body, inner)})`
      }
      case 'CallExpression':
        if (n.callee.type !== 'Identifier' || scope.has(n.callee.name) || !consts.get(n.callee.name)) bad(n, 'calling anything but a helper arrow of this file')
        return `${n.callee.name}(${many(n.arguments, scope)})`
      default: return bad(n, n?.type)
    }
  }
  const none = new Set()
  const vars = (d) => {
    if (!['const', 'let', 'var'].includes(d.kind)) bad(d, d.kind)
    return 'const ' + d.declarations.map((v) => {
      if (v.id.type !== 'Identifier' || !v.init) bad(v, 'this declaration')
      const s = `${v.id.name} = ${expr(v.init, none)}`
      if (v.id.name === 'then') bad(v, 'the name then') // module có export "then" bị import() coi là lời hứa: lệnh treo, không báo lỗi
      consts.set(v.id.name, v.init.type === 'ArrowFunctionExpression')
      return s
    }).join(', ')
  }
  if (ast.program.directives.length) bad(ast.program.directives[0], 'a directive')
  return ast.program.body.map((n) => {
    if (n.type === 'VariableDeclaration') return vars(n)
    if (n.type === 'ExportDefaultDeclaration') return 'export default ' + expr(n.declaration, none)
    if (n.type === 'ExportNamedDeclaration' && n.declaration?.type === 'VariableDeclaration') return 'export ' + vars(n.declaration)
    if (n.type === 'ExportNamedDeclaration' && !n.declaration && !n.source && n.specifiers.every((s) => s.exported.type === 'Identifier' && s.exported.name !== 'then' && consts.has(s.local.name)))
      return `export { ${n.specifiers.map((s) => `${s.local.name} as ${s.exported.name}`).join(', ')} }`
    return n.type === 'EmptyStatement' ? '' : bad(n, n.type)
  }).join(';\n') + ';\n'
}

registerHooks({
  load(url, context, next) {
    if (!url.startsWith('file:')) return next(url, context)
    const file = realpathSync.native(fileURLToPath(new URL(url)))
    if (file.toLowerCase().endsWith('.json') && context.importAttributes?.type === 'json') return next(url, context)
    const bytes = readFileSync(file)
    if (authored(file, bytes)) return { format: 'module', source: dataOnly(bytes.toString('utf8'), file), shortCircuit: true }
    const r = next(url, context)
    return r.format === 'module' ? { ...r, source: bytes } : r // đúng nội dung vừa so, không đọc lại từ đĩa
  },
})

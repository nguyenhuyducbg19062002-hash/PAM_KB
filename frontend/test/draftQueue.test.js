import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDraftQueue, replyKey } from '../src/draftQueue.js'

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms))
const d = (text, key = 'idea') => ({ project: 'p', key, text, base: 'b' })

/** server giả: saved là bản đang giữ; fail / hold để dựng lỗi và chậm */
function rig(opt = {}) {
  const s = { saved: {}, calls: [], fail: null, hold: null, others: [] }
  s.q = createDraftQueue({
    retryMs: 10,
    tab: 't',
    onOther: (id) => s.others.push(id),
    send: async (b) => {
      s.calls.push(b)
      if (s.hold) await s.hold
      if (s.fail) throw s.fail
      s.saved[b.key] = b.text
      return { ok: true, at: b.at, ...opt.reply }
    },
  })
  s.state = (key = 'idea') => s.q.states.get('p|' + key)?.state
  return s
}

test('ghi khi hàng đợi rỗng nhiều lần rồi vẫn giữ nháp tiếp', { timeout: 2000 }, async () => {
  const s = rig()
  for (let i = 0; i < 3; i++) await s.q.pump() // bấm Đăng xuất rồi Hủy
  await s.q.push(d('sau khi hủy'))
  assert.equal(s.saved.idea, 'sau khi hủy')
  assert.equal(s.state(), 'kept')
  await Promise.all([s.q.pump(), s.q.pump()])
  await s.q.push(d('nữa'))
  assert.equal(s.saved.idea, 'nữa')
})

test('ghi ngay lúc lượt trước vừa xong', { timeout: 2000 }, async () => {
  const s = rig()
  const first = s.q.pump()
  const second = s.q.push(d('chen vào'))
  await Promise.all([first, second])
  assert.equal(s.saved.idea, 'chen vào')
})

test('mất mạng thì chưa báo đã giữ, có lại thì tự ghi', { timeout: 2000 }, async () => {
  const s = rig()
  s.fail = new Error('Network Error')
  await s.q.push(d('lúc mất mạng'))
  assert.equal(s.state(), 'pending')
  assert.equal(s.q.failing, true)
  s.fail = null
  await tick(40)
  assert.equal(s.saved.idea, 'lúc mất mạng')
  assert.equal(s.state(), 'kept')
  assert.equal(s.q.failing, false)
})

test('gõ trong lúc đang ghi: chỉ xong khi bản mới nhất đã ghi', { timeout: 2000 }, async () => {
  const s = rig()
  let go
  s.hold = new Promise((r) => { go = r })
  s.q.push(d('một'))
  await tick()
  s.q.typed('p|idea') // vừa gõ, chưa kịp thành lời ghi
  go()
  await tick(5)
  assert.equal(s.saved.idea, 'một')
  assert.equal(s.state(), 'pending')
  s.hold = null
  s.q.push(d('hai'))
  await s.q.push(d('ba'))
  assert.equal(s.saved.idea, 'ba')
  assert.equal(s.state(), 'kept')
  const at = s.calls.map((c) => c.at)
  assert.deepEqual(at, [...new Set(at)].sort((a, b) => a - b), 'giờ luôn tăng')
  assert.equal(s.calls.at(-1).prev, s.calls.at(-2).at, 'nói cho server biết bản đang thay')
})

test('server không giữ thì báo lý do; ô khác ghi được không xóa lời báo đó', { timeout: 2000 }, async () => {
  const s = rig()
  s.fail = { response: { status: 400, data: { error: 'quá dài' } } }
  await s.q.push(d('x'))
  s.fail = null
  await s.q.push(d('y', 'note'))
  assert.deepEqual(s.q.states.get('p|idea'), { state: 'refused', reason: 'quá dài', text: 'x' })
  assert.equal(s.q.unkept('p|idea'), 'x', 'màn khóa còn chép ra được')
  assert.equal(s.q.unkept('p|note'), null)
  await s.q.push(d('ngắn'))
  assert.equal(s.state(), 'kept')
})

test('server xác nhận một bản khác thì không coi là đã giữ', { timeout: 2000 }, async () => {
  const s = rig({ reply: { at: 1 } })
  await s.q.push(d('x'))
  assert.equal(s.state(), 'refused')
  assert.equal(await s.q.shelve('p', 'idea', 'x'), false)
})

test('cửa sổ khác cũng đang gõ thì được báo', { timeout: 2000 }, async () => {
  const s = rig({ reply: { other: true } })
  await s.q.push(d('x'))
  assert.deepEqual(s.others, ['p|idea'])
})

test('đồng hồ máy lùi: bản chờ và bản mới đều mang giờ không ở tương lai', { timeout: 2000 }, async () => {
  let t = 10_000_000
  const calls = []
  let down = true
  const q = createDraftQueue({ now: () => t, retryMs: 5, send: async (b) => { calls.push({ ...b }); if (down) throw new Error('x'); return { ok: true, at: b.at } } })
  await q.push(d('trước khi lùi'))
  t -= 600_000
  down = false
  await tick(30)
  assert.ok(calls.at(-1).at <= t + 60_000)
  assert.equal(q.states.get('p|idea').state, 'kept')
  await q.push(d('sau'))
  assert.ok(calls.at(-1).at <= t + 60_000)
  assert.equal(q.states.get('p|idea').state, 'kept')
})

test('bỏ nháp thì không còn chữ chờ', { timeout: 2000 }, async () => {
  const s = rig()
  await s.q.push(d('x'))
  await s.q.push(d(null))
  assert.equal(s.state(), undefined)
})

test('nháp trả lời gắn với bước và câu hỏi', () => {
  const a = replyKey('omni', 'Bước SPECS (2/5)', 'Chọn màu áo nào?')
  assert.deepEqual(a, replyKey('omni', 'Bước SPECS (3/5)', 'chọn màu  áo nào? '))
  assert.notEqual(a.key, replyKey('omni', 'Bước SPECS', 'Câu khác').key)
  assert.ok(a.key.startsWith(a.near))
  assert.match(a.key, /^reply-[a-z0-9]{1,24}-[a-z0-9-]{1,20}$/)
})

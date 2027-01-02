// Hàng đợi ghi nháp, không phụ thuộc Vue / mạng để test chạy được bằng node (frontend/test/draftQueue.test.js).
// Mỗi ô chỉ giữ lời ghi mới nhất; ô chỉ thành 'kept' khi server xác nhận đúng bản mới nhất đó.

/**
 * send(body) → { ok, at, other }; lỗi có response.status 400 / 409 = server không giữ bản này, lỗi khác = thử lại.
 * onOther(id): server đang giữ thêm một bản khác của ô này (gõ ở cửa sổ khác).
 */
export function createDraftQueue({ send, onChange = () => {}, onOther = () => {}, now = Date.now, retryMs = 3000, tab = '' }) {
  const queue = new Map()    // id → lời ghi đang chờ
  const typing = new Set()   // ô vừa gõ, chưa kịp thành lời ghi
  const states = new Map()   // id → { state: 'pending' | 'kept' | 'refused', reason, text }; text: chữ mà server chưa xác nhận đã giữ
  const seen = new Map()     // id → giờ của bản nháp trên server mà cửa sổ này biết
  let pumping = null
  let failing = false        // lần gửi gần nhất không tới được server
  let retry
  let last = 0

  const idOf = (d) => d.project + '|' + d.key
  // luôn tăng, trừ khi đồng hồ máy vừa lùi: giờ ở tương lai thì server không nhận
  const stamp = () => (last = last > now() + 60_000 ? now() : Math.max(now(), last + 1))
  function set(id, state, text = '', reason = '') {
    if (state) states.set(id, { state, reason, text: state === 'kept' ? '' : text })
    else states.delete(id)
  }

  function settle(id, d, state, reason) {
    if (queue.get(id) !== d) return // đã có bản mới hơn đang chờ
    queue.delete(id)
    if (!typing.has(id)) set(id, d.text === null ? null : state, d.text, reason)
  }

  async function drain() {
    while (queue.size) {
      const [id, d] = queue.entries().next().value
      if (d.at > now() + 60_000) d.at = stamp() // chờ từ trước khi đồng hồ lùi
      let r
      try {
        r = await send({ ...d, prev: seen.get(id) || 0, tab })
      } catch (e) {
        if (![400, 409].includes(e?.response?.status)) {
          failing = true
          clearTimeout(retry)
          retry = setTimeout(pump, retryMs)
          onChange()
          return
        }
        failing = false
        settle(id, d, 'refused', e.response.data?.error || 'Chưa giữ được chữ trong ô này.')
        onChange()
        continue
      }
      failing = false
      const done = r?.ok === true && r.at === d.at
      if (done) { if (d.text === null) seen.delete(id); else seen.set(id, d.at) }
      settle(id, d, done ? 'kept' : 'refused', done ? '' : 'Chưa giữ được chữ trong ô này.')
      if (r?.other) onOther(id)
      onChange()
    }
  }

  function pump() {
    // .finally chạy sau khi pumping đã được gán, kể cả khi hàng đợi rỗng
    pumping ??= drain().finally(() => { pumping = null; if (queue.size && !failing) return pump() })
    return pumping
  }

  return {
    idOf, pump, states,
    get failing() { return failing },
    /** vừa gõ: chữ mới nhất chưa được giữ */
    typed(id) { typing.add(id); set(id, 'pending', states.get(id)?.text); onChange() },
    /** chữ của ô này mà server chưa giữ được, null = không có */
    unkept: (id) => { const s = states.get(id); return s && s.state !== 'kept' ? s.text : null },
    push(d) {
      const id = idOf(d)
      typing.delete(id)
      queue.set(id, { ...d, at: stamp() })
      if (d.text === null) set(id, null)
      else set(id, 'pending', d.text)
      onChange()
      return pump()
    },
    /** chữ trong ô đã bằng bản đã lưu */
    clear(id) { typing.delete(id); set(id, null); onChange() },
    /** nháp vừa đọc từ server và đang hiện trong ô */
    loaded(id, at) { typing.delete(id); seen.set(id, at); set(id, 'kept'); onChange() },
    forget(id) { seen.delete(id) },
    /** cất một bản sang bên, không đụng nháp đang dùng của ô; true = server đã giữ */
    async shelve(project, key, text) {
      const at = stamp()
      try {
        const r = await send({ project, key, text, base: '', at, prev: 0, tab, shelve: true })
        return r?.ok === true && r.at === at
      } catch { return false }
    },
    /** các lời ghi còn chờ, để gửi lúc trang đang đóng */
    waiting: () => [...queue.entries()].map(([id, d]) => ({ ...d, prev: seen.get(id) || 0, tab })),
    stop() { clearTimeout(retry) },
  }
}

/** khóa nháp của câu trả lời: theo bước + câu hỏi, để việc chạy lại (mã việc mới) vẫn thấy */
export function replyKey(kind, stage, question) {
  const step = (kind + (/Bước\s+([A-Za-z0-9]+)/.exec(stage || '')?.[1] || '')).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24)
  return { key: `reply-${step}-${mark(question.toLowerCase().replace(/\s+/g, ' ').trim()).replace(/^\d+-/, '')}`, near: `reply-${step}-` }
}

/** dấu vết của một bản chữ, để biết nó có đổi sau đó không */
export function mark(s) {
  let a = 0x811c9dc5, b = 5381
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0 }
  return `${s.length}-${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`
}

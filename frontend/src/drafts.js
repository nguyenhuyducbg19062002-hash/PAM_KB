// Bản nháp: chữ đang gõ chưa bấm Lưu được tự giữ ở máy này (server ghi drafts.json), để bị khóa, đăng xuất hay app tự tắt thì vào lại vẫn còn.
// Server nhận ghi nháp cả khi đang khóa (chữ vừa gõ trước lúc khóa), còn đọc thì phải đăng nhập.
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import api, { putOnLeave } from './api'
import { createDraftQueue, mark, replyKey } from './draftQueue'

export { replyKey }

/** các ô đang có chữ chưa lưu thật: id → { state, reason }; failing = không gửi được tới server */
const unsaved = reactive({ fields: {}, failing: false })
const live = new Map()    // id → ô đang hiện trên màn hình
const queue = createDraftQueue({
  tab: Math.random().toString(36).slice(2, 12),
  send: (d) => api.put('/drafts', d, { quiet: true }),
  onChange: () => { unsaved.fields = Object.fromEntries(queue.states); unsaved.failing = queue.failing },
  onOther: (id) => live.get(id)?.findOlder(),
})

/** vừa vào app: câu báo bản nháp đầu tiên tự cuộn vào tầm mắt (ô soạn thường nằm cuối trang) */
export const arrival = { fresh: true }
const states = computed(() => Object.values(unsaved.fields).map((f) => f.state))
/** có chữ mà server chưa xác nhận đã giữ đúng bản mới nhất */
export const notKept = computed(() => states.value.some((s) => s !== 'kept'))
/** câu nhắc dùng chung cho hộp đăng xuất, băng mất mạng, màn khóa; '' = không có chữ nào đang soạn dở */
export const unsavedNote = computed(() => !states.value.length ? ''
  : states.value.includes('refused') || (unsaved.failing && notKept.value) ? 'Chữ đang soạn chưa giữ lại được, hãy chép ra chỗ khác trước.'
    : notKept.value ? 'Đang giữ lại chữ đang soạn…'
      : 'Chữ đang soạn chưa lưu đã được giữ thành bản nháp, vào lại là thấy.')

/** ghi ngay mọi nháp còn chờ (trước khi đăng xuất) */
export async function flushDrafts() {
  live.forEach((d) => d.flush())
  await queue.pump()
}

// đóng / tải lại trang: không còn lúc nào để chờ
window.addEventListener('pagehide', () => {
  live.forEach((d) => d.flush())
  for (const d of queue.waiting()) putOnLeave('/drafts', d)
})

/** tab IDEA đang xem của từng dự án: vào lại dự án thì không nhảy về tab đầu */
export const ideaTab = {}

const SHELF = ['-cu', '-cu2', '-cu3'] // các bản khác của cùng một ô (DraftStore)

/**
 * Một ô soạn có giữ nháp. read / write: lấy / đặt chữ đang hiện trong ô.
 * load(saved) sau khi tải bản đã lưu; savedAs(text) sau khi lưu thật; replace(text) khi app đặt chữ khác vào ô.
 * Bản đã lưu đổi sau khi gõ nháp, hay hai cửa sổ cùng gõ: không bản nào bị đè, bản kia thành "older" để người dùng tự chọn.
 * near: không có nháp đúng khóa thì nháp có khóa bắt đầu như vậy cũng được đưa ra làm "older".
 */
export function useDraft(project, key, read, write, near = '') {
  const id = queue.idOf({ project, key })
  const note = ref(null)   // { at } — chữ trong ô là bản nháp vừa khôi phục
  const older = ref(null)  // { key, text, at } — một bản khác của ô này
  let base = null
  let timer = null

  const dirty = () => base !== null && (read() ?? '') !== base
  function put() {
    clearTimeout(timer)
    timer = null
    if (base === null) return
    if (dirty()) { queue.push({ project, key, text: read() ?? '', base: mark(base) }); return }
    note.value = null
    if (queue.states.has(id)) queue.push({ project, key, text: null })
  }
  const drop = (k) => queue.push({ project, key: k, text: null })
  const all = () => api.get('/drafts', { params: { project }, quiet: true }).catch(() => ({})) // không đọc được nháp: dùng bản đã lưu
  function pickOlder(m) {
    const keys = SHELF.map((s) => key + s)
    if (near) keys.push(...Object.keys(m).filter((k) => k.startsWith(near) && k !== key && !live.has(queue.idOf({ project, key: k }))))
    const k = keys.filter((x) => m[x]?.text).sort((a, b) => m[b].at - m[a].at)[0]
    older.value = k ? { key: k, text: m[k].text, at: m[k].at } : null
  }
  const draft = {
    note, older, dirty,
    /** vì sao chữ trong ô chưa giữ được ('' = không có gì phải báo) */
    problem: computed(() => (unsaved.fields[id]?.state === 'refused' ? unsaved.fields[id].reason : '')),
    flush: () => { if (timer) put() },
    /** đang gõ dở trên đúng bản đã lưu này: đừng đặt lại chữ trong ô */
    keeps: (saved) => dirty() && base === (saved ?? ''),
    findOlder: async () => pickOlder(await all()),
    async load(saved) {
      saved ??= ''
      draft.flush()
      if (draft.keeps(saved)) return
      base = null
      const shown = read() ?? ''
      await queue.pump()
      const m = await all()
      base = saved
      const d = m[key]
      if (d) queue.loaded(id, d.at)
      else { queue.forget(id); queue.clear(id) }
      pickOlder(m)
      if ((read() ?? '') !== shown) { // người dùng đã gõ trong lúc đang tải: giữ chữ đang gõ
        if (d && d.text !== base && await queue.shelve(project, key, d.text)) draft.findOlder()
        put()
        return
      }
      if (!d) return
      if (d.text === base) { put(); return }
      if (d.base === mark(base)) { write(d.text); note.value = { at: d.at }; return }
      if (!await queue.shelve(project, key, d.text)) { older.value = { key, text: d.text, at: d.at }; return }
      if (!dirty()) put()
      await draft.findOlder()
    },
    savedAs(text) { base = text ?? ''; note.value = null; put() },
    discard() { write(base); put() },
    /** đặt chữ khác vào ô; chữ đang có được giữ thành bản nháp. false = người dùng không muốn thay */
    async replace(text) {
      const cur = read() ?? ''
      if (cur.trim() && cur !== text) {
        if (!await queue.shelve(project, key, cur)) {
          try {
            await ElMessageBox.confirm('Chữ đang có trong ô sẽ mất vì chưa giữ lại được thành bản nháp. Vẫn thay?', 'Thay nội dung', { type: 'warning', confirmButtonText: 'Vẫn thay', cancelButtonText: 'Thôi' })
          } catch { return false }
        }
        await draft.findOlder()
      }
      write(text)
      note.value = null
      put()
      return true
    },
    async takeOlder() {
      const { key: k, text } = older.value
      await drop(k) // trước khi cất chữ đang có: nó có thể vào đúng chỗ này
      if (dirty() && !await draft.replace(text)) { await queue.shelve(project, key, text); await draft.findOlder(); return }
      write(text)
      put()
      await draft.findOlder()
    },
    async dropOlder() { const k = older.value.key; older.value = null; await drop(k); await draft.findOlder() },
  }
  watch(read, () => {
    if (base === null) return
    if (dirty()) queue.typed(id)
    clearTimeout(timer)
    timer = setTimeout(put, 400)
  })
  live.set(id, draft)
  onBeforeUnmount(() => { draft.flush(); if (live.get(id) === draft) live.delete(id) })
  return draft
}

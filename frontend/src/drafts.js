// Bản nháp: chữ đang gõ chưa bấm Lưu được tự giữ ở máy này (server ghi drafts.json), để bị khóa, đăng xuất hay app tự tắt thì vào lại vẫn còn.
// Server nhận ghi nháp cả khi đang khóa (chữ vừa gõ trước lúc khóa), còn đọc thì phải đăng nhập.
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import api, { putOnLeave } from './api'

/** ô nào đang có chữ chưa lưu thật; failed = nháp chưa ghi được */
export const unsaved = reactive({ keys: {}, failed: false })
/** vừa vào app: câu báo bản nháp đầu tiên tự cuộn vào tầm mắt (ô soạn thường nằm cuối trang) */
export const arrival = { fresh: true }
export const hasUnsaved = computed(() => Object.keys(unsaved.keys).length > 0)
/** câu nhắc dùng chung cho hộp đăng xuất, băng mất mạng, màn khóa; '' = không có chữ nào đang soạn dở */
export const unsavedNote = computed(() => !hasUnsaved.value ? ''
  : unsaved.failed ? 'Chữ đang soạn chưa giữ lại được, hãy chép ra chỗ khác trước.'
    : 'Chữ đang soạn chưa lưu đã được giữ thành bản nháp, vào lại là thấy.')

const live = new Set()    // các ô đang hiện trên màn hình
const queue = new Map()   // nháp chờ ghi: mỗi ô chỉ giữ bản mới nhất
let pumping = null
let retry

function pump() {
  return (pumping ??= (async () => {
    try {
      while (queue.size) {
        const [k, d] = queue.entries().next().value
        try { await api.put('/drafts', d, { quiet: true }) } catch (e) {
          if (e.response?.status !== 400) throw e // 400: ô này không ghi được (quá dài), thử lại cũng vậy
          unsaved.failed = true
          if (queue.get(k) === d) queue.delete(k)
          continue
        }
        unsaved.failed = false
        if (queue.get(k) === d) queue.delete(k)
      }
    } catch {
      unsaved.failed = true
      clearTimeout(retry)
      retry = setTimeout(pump, 3000)
    } finally { pumping = null }
  })())
}

function push(d) { queue.set(d.project + '|' + d.key, { ...d, at: Date.now() }); return pump() }

/** ghi ngay mọi nháp còn chờ (trước khi đăng xuất) */
export async function flushDrafts() {
  live.forEach((d) => d.flush())
  await pump()
}

// đóng / tải lại trang: không còn lúc nào để chờ
window.addEventListener('pagehide', () => {
  live.forEach((d) => d.flush())
  for (const d of queue.values()) putOnLeave('/drafts', d)
})

/** ô trả lời câu hỏi của Claude: khóa nháp theo việc + câu hỏi */
export const replyKey = (jobId, questionId) => 'reply-' + (jobId + questionId).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20)
/** bỏ nháp của một ô không còn nữa (câu hỏi đã hết hạn) */
export function dropDraft(project, key) {
  if (!unsaved.keys[project + '|' + key]) return
  delete unsaved.keys[project + '|' + key]
  push({ project, key, text: null })
}
/** tab IDEA đang xem của từng dự án: panel dựng lại mỗi khi có việc bắt đầu / xong, không được nhảy về tab đầu */
export const ideaTab = {}

const hash = (s) => { // dấu vết của bản đã lưu, để biết bản đó có đổi sau khi gõ nháp không
  let a = 0x811c9dc5, b = 5381
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0 }
  return `${s.length}-${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`
}

/**
 * Một ô soạn có giữ nháp. read / write: lấy / đặt chữ đang hiện trong ô.
 * load(saved) sau khi tải bản đã lưu; savedAs(text) sau khi lưu thật.
 * Bản đã lưu đổi sau khi gõ nháp thì không đè: nháp thành "older", người dùng tự chọn.
 */
export function useDraft(project, key, read, write) {
  const id = project + '|' + key
  const note = ref(null)   // { at } — chữ trong ô là bản nháp vừa khôi phục
  const older = ref(null)  // { text, at } — nháp không hợp với bản đã lưu hiện nay
  let base = null
  let timer = null

  function put() {
    clearTimeout(timer)
    timer = null
    if (base === null) return
    const text = read() ?? ''
    if (text !== base) { unsaved.keys[id] = true; push({ project, key, text, base: hash(base) }); return }
    note.value = null
    if (unsaved.keys[id]) { delete unsaved.keys[id]; push({ project, key, text: null }) }
  }
  const draft = {
    note, older,
    dirty: () => base !== null && (read() ?? '') !== base,
    flush: () => { if (timer) put() },
    async load(saved) {
      draft.flush()
      base = null
      let all = {}
      if (queue.size) await pump()
      try { all = await api.get('/drafts', { params: { project }, quiet: true }) } catch { /* không đọc được nháp: dùng bản đã lưu */ }
      base = saved ?? ''
      const d = all[key]
      const old = all[key + '-cu']
      older.value = old ? { text: old.text, at: old.at } : null
      if (!d || d.text === base) { if (d) push({ project, key, text: null }); delete unsaved.keys[id]; note.value = null; return }
      if (d.base === hash(base)) { unsaved.keys[id] = true; write(d.text); note.value = { at: d.at }; return }
      older.value = { text: d.text, at: d.at }
      delete unsaved.keys[id]
      push({ project, key: key + '-cu', text: d.text, base: '' })
      push({ project, key, text: null })
    },
    savedAs(text) { base = text ?? ''; note.value = null; put() },
    discard() { write(base); put() },
    takeOlder() { const t = older.value.text; draft.dropOlder(); write(t); put() },
    dropOlder() { older.value = null; push({ project, key: key + '-cu', text: null }) },
  }
  watch(read, () => {
    if (base === null) return
    if (draft.dirty()) unsaved.keys[id] = true
    clearTimeout(timer)
    timer = setTimeout(put, 400)
  })
  live.add(draft)
  onBeforeUnmount(() => { draft.flush(); live.delete(draft) })
  return draft
}

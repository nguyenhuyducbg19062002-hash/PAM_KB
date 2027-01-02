// Bản nháp: chữ đang gõ chưa bấm Lưu được tự giữ ở máy này (server ghi drafts.json), để bị khóa, đăng xuất hay app tự tắt thì vào lại vẫn còn.
// Server nhận ghi nháp cả khi đang khóa (chữ vừa gõ trước lúc khóa), còn đọc thì phải đăng nhập.
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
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
  onOther: (id) => live.get(id)?.findOthers(),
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

/** tên ô và cách đọc chữ của ô (vài ô giữ nháp dạng JSON) */
const json = (show) => (t) => { try { return show(JSON.parse(t)) } catch { return t } }
const FORM = { aiGenre: 'Thể loại', aiTopic: 'Chủ đề', aiTone: 'Tông cảm xúc', aiHook: 'Kiểu mở đầu', competitorText: 'Phim đối thủ', remixStrategy: 'Chiến lược cải biên' }
const FIELDS = {
  idea: ['IDEA'], target: ['Thời lượng đích'], script: ['Kịch bản'], characters: ['Nhân vật'], note: ['Lý do duyệt'], intervention: ['Can thiệp'], bulk: ['Ghi nhanh kết quả render'],
  'idea-form': ['Gợi ý / cải biên IDEA', json((o) => Object.entries(FORM).filter(([k]) => o[k]).map(([k, l]) => `${l}: ${o[k]}`).join('\n'))],
  'render-note': ['Ghi chú render', json((o) => `Segment ${o.n}: ${o.text}`)],
  rules: ['Quy chuẩn', json((l) => l.map((r) => [`■ ${r.name}`, r.description, r.rules].filter(Boolean).join('\n')).join('\n\n'))],
}
const field = (key) => FIELDS[key.replace(/-cu\d?$/, '')] || ['Trả lời Claude']
/** chữ nháp ở dạng người đọc được */
export const readable = (key, text) => (field(key)[1] || ((t) => t))(text)
/** chữ còn nằm trong trang mà server chưa giữ được: màn khóa cho xem và chép ra */
export const unkept = computed(() => Object.entries(unsaved.fields).filter(([, f]) => f.state !== 'kept' && f.text)
  .map(([id, f]) => { const key = id.slice(id.indexOf('|') + 1); return { id, label: field(key)[0], text: readable(key, f.text) } }))

/** tab IDEA đang xem của từng dự án: vào lại dự án thì không nhảy về tab đầu */
export const ideaTab = {}

const SHELF = ['-cu', ...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => '-cu' + n)] // các bản khác của cùng một ô (DraftStore)

/**
 * Một ô soạn có giữ nháp. read / write: lấy / đặt chữ đang hiện trong ô.
 * load(saved) sau khi tải bản đã lưu; savedAs(text) sau khi lưu thật; replace(text) khi app đặt chữ khác vào ô.
 * Bản đã lưu đổi sau khi gõ nháp, hay hai cửa sổ cùng gõ: không bản nào bị đè, bản kia vào "others" để người dùng tự chọn.
 * near: không có nháp đúng khóa thì nháp có khóa bắt đầu như vậy cũng vào "others".
 */
export function useDraft(project, key, read, write, near = '') {
  const id = queue.idOf({ project, key })
  const note = ref(null)   // { at } — chữ trong ô là bản nháp vừa khôi phục
  const found = ref([])
  /** các bản khác của ô này, mới nhất trước: [{ key, text, at }]; bản giống hệt chữ đang hiện thì khỏi nhắc */
  const others = computed(() => found.value.filter((o) => o.text !== (read() ?? '')))
  /** chưa biết có nháp hay không: ô đang trống chưa chắc là trống thật */
  const loading = ref(true)
  /** DraftNote mở danh sách nháp khi số này tăng */
  const tidy = ref(0)
  const shelfKeys = SHELF.map((s) => key + s)
  const full = () => found.value.filter((o) => shelfKeys.includes(o.key)).length >= SHELF.length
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
  /** xóa hẳn một bản trong danh sách; không xóa được thì báo */
  async function remove(o) {
    try { await api.delete('/drafts', { params: { project, key: o.key, at: o.at }, quiet: true }); return true } catch (e) {
      ElMessage.error(e.response?.data?.error || 'Chưa xóa được bản nháp này. Thử lại sau ít giây.')
      return false
    }
  }
  const all = () => api.get('/drafts', { params: { project }, quiet: true }).catch(() => ({})) // không đọc được nháp: dùng bản đã lưu
  function pickOthers(m) {
    const keys = [...shelfKeys]
    if (near) keys.push(...Object.keys(m).filter((k) => k.startsWith(near) && k !== key && !live.has(queue.idOf({ project, key: k }))))
    found.value = keys.filter((x) => m[x]?.text).map((k) => ({ key: k, text: m[k].text, at: m[k].at })).sort((a, b) => b.at - a.at)
  }
  const draft = {
    key, note, others, dirty, loading, tidy,
    /** chữ mờ trong ô trống */
    hint: (text = '') => (loading.value ? 'Đang tải…' : text),
    /** vì sao chữ trong ô chưa giữ được ('' = không có gì phải báo) */
    problem: computed(() => (unsaved.fields[id]?.state === 'refused' ? unsaved.fields[id].reason : '')),
    flush: () => { if (timer) put() },
    /** đang gõ dở trên đúng bản đã lưu này: đừng đặt lại chữ trong ô */
    keeps: (saved) => dirty() && base === (saved ?? ''),
    findOthers: async () => pickOthers(await all()),
    /** cất chữ đang có thành một bản khác; false = chưa giữ được */
    async stash() { const ok = await queue.shelve(project, key, read() ?? ''); await draft.findOthers(); return ok },
    async load(saved) {
      try { await draft.read(saved ?? '') } finally { loading.value = false }
    },
    async read(saved) {
      draft.flush()
      if (draft.keeps(saved)) return
      base = null
      const shown = read() ?? ''
      await queue.pump()
      const mine = queue.unkept(id) // gõ trước lúc bị khóa mà chưa giữ được: còn trong trang thì đưa lại vào ô
      const m = await all()
      base = saved
      const d = m[key]
      if (d) queue.loaded(id, d.at)
      else { queue.forget(id); queue.clear(id) }
      pickOthers(m)
      const typed = () => (read() ?? '') !== shown || shown !== saved
      if (mine && !typed()) write(mine)
      if (typed()) { // người dùng đã gõ trong lúc đang tải: giữ chữ đang gõ
        if (d && d.text !== base && d.text !== read() && !await queue.shelve(project, key, d.text)) queue.forget(id) // chưa cất được: server sẽ coi là bản của cửa sổ khác, không đè
        put()
        await queue.pump()
        await draft.findOthers()
        return
      }
      if (!d) return
      if (d.text === base) { put(); return }
      if (d.base === mark(base)) { write(d.text); note.value = { at: d.at }; return }
      if (!await queue.shelve(project, key, d.text)) { queue.forget(id); found.value = [{ key, text: d.text, at: d.at }, ...found.value]; return }
      if (!dirty()) put()
      await draft.findOthers()
    },
    savedAs(text) { base = text ?? ''; note.value = null; put() },
    discard() { write(base); put() },
    /** đặt chữ khác vào ô; chữ đang có được giữ thành bản nháp, trừ khi nó do app đặt và lấy lại được (known). false = người dùng không muốn thay */
    async replace(text, known = () => false) {
      const cur = read() ?? ''
      if (cur.trim() && cur !== text && !known(cur)) {
        if (!await draft.stash()) {
          const max = full()
          try {
            await ElMessageBox.confirm(max
              ? `Ô này đã đầy ${SHELF.length} bản nháp nên chưa cất được chữ đang có. Bấm "Để tôi dọn bớt", chọn bản không cần rồi bấm "Xóa bản này", sau đó làm lại. Bấm "Vẫn thay" thì chữ đang có trong ô sẽ mất.`
              : 'Chữ đang có trong ô sẽ mất vì chưa giữ lại được thành bản nháp. Vẫn thay?',
            max ? 'Đã đầy bản nháp' : 'Thay nội dung', { type: 'warning', confirmButtonText: 'Vẫn thay', cancelButtonText: max ? 'Để tôi dọn bớt' : 'Thôi', distinguishCancelAndClose: true })
          } catch (e) { if (max && e === 'cancel') tidy.value++; return false }
        }
      }
      write(text)
      note.value = null
      put()
      return true
    },
    /** dùng một bản khác; chữ đang gõ dở được cất lại */
    async take(o) {
      await queue.pump()
      let gone = false // bản sắp dùng đã xóa khỏi danh sách (chỗ của nó nay là của chữ vừa cất)
      if (dirty() && !found.value.some((x) => x.text === read())) {
        const swap = full() && shelfKeys.includes(o.key) // đầy chỗ: nhường chính chỗ của bản sắp dùng
        if (swap && !await remove(o)) { await draft.findOthers(); return }
        gone = swap
        if (!await draft.replace(o.text)) { if (swap) await queue.shelve(project, key, o.text); await draft.findOthers(); return }
      }
      write(o.text)
      put()
      await queue.pump()
      if (!gone && o.key !== key && queue.unkept(id) === null) await remove(o) // chữ đã thành nháp của ô: không để lại bản giống hệt
      await draft.findOthers()
    },
    async dropOther(o) { await remove(o); await draft.findOthers() },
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

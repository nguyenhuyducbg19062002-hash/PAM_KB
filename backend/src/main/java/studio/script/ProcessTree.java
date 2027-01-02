package studio.script;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Tiến trình của một việc nằm trong một {@link WinJob}; phần quét dưới đây là lưới thứ hai, cho máy không dùng được Job Object và cho con cháu mở ra trước khi kịp vào nhóm.
 * Cây tiến trình do app mở (claude.exe, node, python và mọi thứ chúng mở tiếp). Windows không giữ quan hệ cha con khi tiến trình giữa đã thoát,
 * nên {@link #scan()} được gọi đều đặn khi việc đang chạy để nhớ từng con cháu; {@link #kill} tắt tất cả, kể cả tiến trình đã mồ côi.
 * Chỉ nhận tiến trình nối được về gốc theo số hiệu cha VÀ giờ bắt đầu: Windows dùng lại số hiệu, so mỗi số hiệu thì có thể tắt nhầm chương trình khác.
 */
final class ProcessTree {
    private final Map<ProcessHandle, Instant> known = new ConcurrentHashMap<>();

    private WinJob group = WinJob.create(); // có sẵn trước tiến trình đầu tiên: lần đầu app phải nạp thư viện, mất vài phần mười giây

    /** Tiến trình gốc app vừa mở: cho vào nhóm cùng các con nó đã kịp mở. */
    synchronized void own(ProcessHandle h) {
        add(h);
        if (group == null) group = WinJob.create(); // việc đã xong và trả nhóm mà lại mở thêm tiến trình
        if (group == null) return;
        group.add(h);
        h.descendants().forEach(d -> { add(d); group.add(d); });
    }

    /** Trả nhóm cho Windows khi không còn tiến trình nào trong đó (trả lúc còn thì Windows tắt chúng). */
    synchronized void release() {
        if (group == null || !group.empty()) return;
        group.close();
        group = null;
    }

    synchronized boolean hasGroup() { return group != null; }

    private synchronized boolean groupEmpty(boolean terminate) {
        if (group == null || group.empty()) return true;
        if (terminate) group.terminate();
        return false;
    }

    private void add(ProcessHandle h) {
        known.computeIfAbsent(h, x -> x.info().startInstant().orElse(Instant.MAX));
    }

    /** Nhớ thêm con cháu mới; tiến trình đã thoát thì nhận nốt các con của nó rồi bỏ khỏi danh sách. */
    synchronized void scan() {
        Set<ProcessHandle> seen = new HashSet<>(); // mỗi lần hỏi descendants() là một lượt chụp cả hệ thống: hỏi từ gốc xuống, con cháu đã thấy thì khỏi hỏi lại
        for (var e : known.entrySet().stream().sorted(Map.Entry.comparingByValue()).toList()) {
            ProcessHandle h = e.getKey();
            if (h.isAlive()) {
                if (!seen.contains(h)) h.descendants().forEach(d -> { seen.add(d); add(d); });
                continue;
            }
            known.remove(h);
            if (ProcessHandle.of(h.pid()).isPresent()) continue; // số hiệu đã thuộc về chương trình khác
            h.children().filter(c -> !c.info().startInstant().orElse(Instant.MIN).isBefore(e.getValue())).forEach(c -> {
                add(c);
                c.descendants().forEach(this::add);
            });
        }
    }

    /** Tắt hết, lặp tới khi không còn tiến trình nào (có thể vừa mở thêm trong lúc tắt) hoặc hết waitMs. Trả về true nếu đã sạch. */
    boolean kill(long waitMs) {
        long end = System.nanoTime() + waitMs * 1_000_000;
        do {
            boolean empty = groupEmpty(true); // trước khi quét: tắt được ngay cả khi máy quá tải, một lượt quét mất vài giây
            scan();
            List<ProcessHandle> alive = known.keySet().stream().filter(ProcessHandle::isAlive).toList();
            if (empty && alive.isEmpty() && known.isEmpty()) { release(); return true; }
            alive.forEach(ProcessHandle::destroyForcibly);
            try {
                Thread.sleep(30);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                return false;
            }
        } while (System.nanoTime() < end);
        return false;
    }
}

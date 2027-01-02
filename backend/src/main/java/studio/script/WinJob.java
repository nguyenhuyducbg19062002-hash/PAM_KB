package studio.script;

import com.sun.jna.Memory;
import com.sun.jna.Native;
import com.sun.jna.Pointer;
import com.sun.jna.WString;
import com.sun.jna.win32.StdCallLibrary;

/**
 * Job Object của Windows: tiến trình đã vào nhóm thì mọi con cháu mở sau đó tự ở trong nhóm, kể cả khi tiến trình giữa đã thoát, không phụ thuộc lượt quét nào.
 * App bị tắt ngang thì Windows tắt cả nhóm. Không cho tiến trình con tự tách ra (không đặt BREAKAWAY: bash của Git thấy cờ đó là tách ngay).
 */
final class WinJob {
    interface Kernel32 extends StdCallLibrary {
        Pointer CreateJobObjectW(Pointer security, WString name);
        boolean SetInformationJobObject(Pointer job, int kind, Pointer info, int size);
        boolean QueryInformationJobObject(Pointer job, int kind, Pointer info, int size, Pointer used);
        boolean AssignProcessToJobObject(Pointer job, Pointer process);
        boolean TerminateJobObject(Pointer job, int code);
        Pointer OpenProcess(int access, boolean inherit, int pid);
        boolean CloseHandle(Pointer h);
    }

    private static final int ACCOUNTING = 1, EXTENDED_LIMIT = 9, KILL_ON_JOB_CLOSE = 0x2000, TERMINATE_AND_SET_QUOTA = 0x101;
    private static final org.slf4j.Logger LOG = org.slf4j.LoggerFactory.getLogger(WinJob.class);
    private static final Kernel32 K = load();
    private final Pointer job;

    private WinJob(Pointer job) { this.job = job; }

    private static Kernel32 load() {
        try {
            // JNA bung thư viện ra thư mục tạm rồi nạp: thư mục tạm mang tên tài khoản có chữ ngoài bảng mã Windows thì nạp hỏng, còn thư mục app thì chắc chắn đọc được
            if (System.getProperty("jna.tmpdir") == null) System.setProperty("jna.tmpdir", Paths2.data().resolve("jna").toString());
            return System.getProperty("os.name", "").startsWith("Windows") ? Native.load("kernel32", Kernel32.class) : null;
        } catch (Throwable e) { // phần mềm chặn nạp thư viện: vẫn còn cách quét của ProcessTree
            LOG.warn("Không dùng được Job Object, chỉ quét cây tiến trình: {}", e.toString());
            return null;
        }
    }

    /** null = máy này không dùng được */
    static WinJob create() {
        Pointer h = K == null ? null : K.CreateJobObjectW(null, null);
        if (h == null) return null;
        Memory limit = new Memory(144); // JOBOBJECT_EXTENDED_LIMIT_INFORMATION bản 64 bit
        limit.clear();
        limit.setInt(16, KILL_ON_JOB_CLOSE);
        if (K.SetInformationJobObject(h, EXTENDED_LIMIT, limit, (int) limit.size())) return new WinJob(h);
        K.CloseHandle(h);
        return null;
    }

    void add(ProcessHandle p) {
        Pointer h = K.OpenProcess(TERMINATE_AND_SET_QUOTA, false, (int) p.pid());
        if (h == null) return; // đã thoát
        try {
            if (p.isAlive() && !K.AssignProcessToJobObject(job, h) && p.isAlive()) LOG.warn("Không đưa được tiến trình {} vào nhóm: lỗi {}", p.pid(), Native.getLastError());
        } finally {
            K.CloseHandle(h);
        }
    }

    /** chỉ gọi khi {@link #empty()} */
    void close() { K.CloseHandle(job); }

    void terminate() { K.TerminateJobObject(job, 1); }

    boolean empty() {
        Memory m = new Memory(48); // JOBOBJECT_BASIC_ACCOUNTING_INFORMATION, ActiveProcesses ở byte 40
        return K.QueryInformationJobObject(job, ACCOUNTING, m, (int) m.size(), null) && m.getInt(40) == 0;
    }
}

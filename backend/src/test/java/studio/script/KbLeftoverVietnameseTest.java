package studio.script;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Bộ kiểm "bản dịch còn sót tiếng Việt" không được chặn chữ có dấu mà tiếng Anh vẫn dùng (IDEA_08_12_01: Maple Corner Café). */
class KbLeftoverVietnameseTest {

    @Test
    void englishWithBorrowedAccentsIsClean() {
        assertTrue(KbSource.leftoverVietnamese("Richard asks Vanessa and Derek to hand over their name tags. All three leave the café in front of the regular customers.").isEmpty());
        assertTrue(KbSource.leftoverVietnamese("SPATIAL LAYOUT — Maple Corner Café: espresso and register counter, window table, glass door.").isEmpty());
        assertTrue(KbSource.leftoverVietnamese("A young Maple Corner Café employee who works alongside Eleanor.").isEmpty());
        assertTrue(KbSource.leftoverVietnamese("Her fiancé José orders a latté and a crème brûlée at the café's counter.").isEmpty());
        assertTrue(KbSource.leftoverVietnamese("Chloé reads her résumé.").isEmpty());
        // một tên lạ có dấu dùng chung (Noé) vẫn cho qua
        assertTrue(KbSource.leftoverVietnamese("Noé waits by the door.").isEmpty());
    }

    @Test
    void realVietnameseIsCaught() {
        assertEquals(java.util.List.of("Đứng"), KbSource.leftoverVietnamese("Eleanor Đứng by the door."));
        assertFalse(KbSource.leftoverVietnamese("Eleanor bước ra khỏi quán cà phê.").isEmpty());
        assertFalse(KbSource.leftoverVietnamese("Richard nói với Vanessa").isEmpty());
        assertFalse(KbSource.leftoverVietnamese("cà phê sữa").isEmpty());   // chỉ dấu dùng chung nhưng 2 từ lạ
        assertFalse(KbSource.leftoverVietnamese("Mẹ ơi").isEmpty());
    }
}

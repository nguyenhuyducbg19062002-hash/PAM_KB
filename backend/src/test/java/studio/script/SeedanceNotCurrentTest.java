package studio.script;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

/** Xuất Excel bị từ chối chỉ vì ảnh tham chiếu mới (NOT-CURRENT) → app tự chấp nhận ảnh theo tên segment (18/12/2026). */
class SeedanceNotCurrentTest {

    @Test
    void onlyImageChangesAreAccepted() {
        String out = "NOT WRITTEN:\nEP02-S3-C+EP02-S4-A: export is NOT-CURRENT\r\nEP02-S4-B: export is NOT-CURRENT\n";
        assertEquals(List.of("EP02-S3-C", "EP02-S4-A", "EP02-S4-B"), SeedanceRun.notCurrentSegments(out));
        assertTrue(SeedanceRun.notCurrentSegments("NOT WRITTEN:\nEP02-S4-B: export is NOT-CURRENT\nEP03-S5-A: missing prompt.txt\n").isEmpty());
        assertTrue(SeedanceRun.notCurrentSegments("verified").isEmpty());
    }
}

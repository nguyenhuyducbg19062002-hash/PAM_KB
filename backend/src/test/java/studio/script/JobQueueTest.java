package studio.script;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

/** Omni bận ở dự án khác → dự án sau xếp hàng (không báo lỗi) và tự chạy khi Omni rảnh. */
@ExtendWith(TempHome.class)
class JobQueueTest {

    private static JobRegistry registry() throws Exception {
        ProjectStore store = new ProjectStore();
        return new JobRegistry(new CostLedger(store), store);
    }

    private static void waitFor(java.util.function.BooleanSupplier ok) throws Exception {
        long end = System.currentTimeMillis() + 5000;
        while (!ok.getAsBoolean()) {
            if (System.currentTimeMillis() > end) fail("quá giờ chờ");
            Thread.sleep(20);
        }
    }

    @Test
    void secondOmniWaitsThenRunsByItself() throws Exception {
        JobRegistry jobs = registry();
        CountDownLatch release = new CountDownLatch(1);
        CountDownLatch secondRan = new CountDownLatch(1);
        Job a = jobs.start("film-a", "omni", j -> release.await());
        Job b = jobs.start("film-b", "omni", j -> secondRan.countDown());
        Job c = jobs.start("film-c", "omni", j -> { });

        assertEquals(Job.Status.QUEUED, b.status);
        assertTrue(b.stage.contains("film-a"), b.stage);
        assertEquals(Job.Status.QUEUED, c.status);
        assertTrue(c.stage.contains("thứ 2"), c.stage);
        assertTrue(jobs.busy("film-b"), "dự án đang chờ vẫn tính là bận");
        // việc khác loại (writer) của dự án khác vẫn chạy song song được
        assertNotEquals(Job.Status.QUEUED, jobs.start("film-d", "writer", j -> { }).status);

        release.countDown();
        assertTrue(secondRan.await(5, TimeUnit.SECONDS), "dự án b phải tự chạy khi a xong");
        waitFor(() -> c.status == Job.Status.DONE);
        assertEquals(Job.Status.DONE, a.status);
        assertEquals(Job.Status.DONE, b.status);
    }

    @Test
    void stoppingAQueuedProjectRemovesItFromTheQueue() throws Exception {
        JobRegistry jobs = registry();
        CountDownLatch release = new CountDownLatch(1);
        CountDownLatch cRan = new CountDownLatch(1);
        Job a = jobs.start("film-a", "omni", j -> release.await());
        Job b = jobs.start("film-b", "omni", j -> fail("b đã bị dừng, không được chạy"));
        Job c = jobs.start("film-c", "omni", j -> cRan.countDown());

        b.cancel();
        assertEquals(Job.Status.CANCELLED, b.status);
        assertFalse(jobs.busy("film-b"));
        release.countDown();
        assertTrue(cRan.await(5, TimeUnit.SECONDS), "c chạy ngay sau a, bỏ qua b");
        waitFor(() -> c.status == Job.Status.DONE);
        assertEquals(Job.Status.DONE, a.status);
    }

    @Test
    void failureOfTheRunningOmniStillStartsTheNext() throws Exception {
        JobRegistry jobs = registry();
        CountDownLatch release = new CountDownLatch(1);
        Job a = jobs.start("film-a", "omni", j -> { release.await(); throw new IllegalStateException("lỗi thử"); });
        Job b = jobs.start("film-b", "omni", j -> { });
        release.countDown();
        waitFor(() -> b.status == Job.Status.DONE);
        assertEquals(Job.Status.FAILED, a.status);
    }

    /** app đang dừng mọi việc: dự án trước vừa dừng thì dự án chờ không được nhảy vào chạy */
    @Test
    void theQueueDoesNotAdvanceAfterStopping() throws Exception {
        JobRegistry jobs = registry();
        java.util.concurrent.atomic.AtomicBoolean secondRan = new java.util.concurrent.atomic.AtomicBoolean();
        CountDownLatch release = new CountDownLatch(1);
        Job a = jobs.start("film-a", "omni", j -> release.await());
        Job b = jobs.start("film-b", "omni", j -> secondRan.set(true));
        jobs.close("đang dừng");
        release.countDown();
        waitFor(() -> a.status == Job.Status.DONE);
        Thread.sleep(200);
        assertFalse(secondRan.get());
        jobs.stopAll("đang dừng", 1000);
        assertEquals(Job.Status.PAUSED, b.status);
    }
}

package studio.script;

/** Giá ước tính USD / 1 triệu token (bảng giá Anthropic). */
public final class Pricing {
    private Pricing() {}

    public static double cost(String model, long in, long out, long cacheRead, long cacheWrite) {
        double pin, pout;
        String m = model == null ? "" : model;
        if (m.startsWith("claude-fable")) { pin = 10; pout = 50; }
        else if (m.startsWith("claude-opus-5-5")) { pin = 4; pout = 20; }
        else if (m.startsWith("claude-opus")) { pin = 5; pout = 25; }
        else if (m.startsWith("claude-sonnet")) { pin = 2; pout = 10; }
        else if (m.startsWith("claude-haiku-5")) { pin = 0.10; pout = 0.50; }
        else if (m.startsWith("claude-haiku")) { pin = 1; pout = 5; }
        else { pin = 4; pout = 20; }
        double read = m.startsWith("claude-fable") ? 0.25 : m.startsWith("claude-haiku-5") ? 0.01 : 0.20;
        return (in * pin + out * pout + cacheRead * read + cacheWrite * pin * 1.25) / 1_000_000.0;
    }
}

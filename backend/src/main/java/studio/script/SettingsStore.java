package studio.script;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.stereotype.Component;

import java.nio.file.Files;
import java.nio.file.Path;

@Component
public class SettingsStore {
    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);
    private final Path file = Paths2.data().resolve("settings.json");
    private Settings cached;

    public synchronized Settings get() {
        if (cached == null) {
            try {
                cached = Files.exists(file) ? M.readValue(file.toFile(), Settings.class) : new Settings();
            } catch (Exception e) {
                cached = new Settings();
            }
            String env = System.getenv("ANTHROPIC_API_KEY");
            if ((cached.apiKey == null || cached.apiKey.isBlank()) && env != null) cached.apiKey = env;
        }
        return cached;
    }

    public synchronized void save(Settings s) throws Exception {
        ProjectStore.writeJson(M, file, s);
        cached = s;
    }

    /** Bản trả về giao diện: không bao giờ gửi nguyên API key ra ngoài */
    public static String mask(String key) {
        if (key == null || key.length() < 12) return key == null || key.isEmpty() ? "" : "••••";
        return key.substring(0, 7) + "…" + key.substring(key.length() - 4);
    }
}

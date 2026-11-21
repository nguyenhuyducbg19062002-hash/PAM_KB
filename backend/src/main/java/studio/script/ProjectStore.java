package studio.script;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

@Component
public class ProjectStore {
    public static final String SCRIPT = "final script.md";
    public static final String CHARACTERS = "characters.md";
    private static final ObjectMapper M = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT)
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
    private final Path root = Paths2.data().resolve("projects");

    public Path dir(String id) {
        if (!id.matches("[a-z0-9-]+")) throw new IllegalArgumentException("id không hợp lệ");
        return root.resolve(id);
    }

    public Path inputDir(String id) { return dir(id).resolve("input"); }

    public boolean exists(String id) { return id != null && id.matches("[a-z0-9-]+") && Files.exists(dir(id).resolve("project.json")); }

    public synchronized List<Project> list() throws Exception {
        Files.createDirectories(root);
        List<Project> out = new ArrayList<>();
        try (Stream<Path> s = Files.list(root)) {
            for (Path p : s.toList()) {
                Path f = p.resolve("project.json");
                if (Files.exists(f)) out.add(M.readValue(f.toFile(), Project.class));
            }
        }
        out.sort(Comparator.comparingLong((Project p) -> p.updatedAt).reversed());
        return out;
    }

    public synchronized Project get(String id) throws Exception {
        Path f = dir(id).resolve("project.json");
        if (!Files.exists(f)) throw new IllegalArgumentException("Không có dự án " + id);
        return M.readValue(f.toFile(), Project.class);
    }

    public synchronized Project create(String name) throws Exception {
        Project p = new Project();
        String base = slug(name);
        String id = base;
        for (int i = 2; Files.exists(dir(id)); i++) id = base + "-" + i;
        p.id = id;
        p.name = name.trim();
        p.createdAt = p.updatedAt = System.currentTimeMillis();
        Files.createDirectories(inputDir(id));
        save(p);
        return p;
    }

    public synchronized void save(Project p) throws Exception {
        p.updatedAt = System.currentTimeMillis();
        Files.createDirectories(dir(p.id));
        M.writeValue(dir(p.id).resolve("project.json").toFile(), p);
    }

    public String readText(String id, String name) throws Exception {
        Path f = inputDir(id).resolve(name);
        return Files.exists(f) ? Files.readString(f, StandardCharsets.UTF_8) : "";
    }

    public void writeText(String id, String name, String text) throws Exception {
        Files.createDirectories(inputDir(id));
        Files.writeString(inputDir(id).resolve(name), text == null ? "" : text, StandardCharsets.UTF_8);
    }

    public synchronized void delete(String id) throws Exception {
        Path d = dir(id);
        if (!Files.exists(d)) return;
        try (Stream<Path> s = Files.walk(d)) {
            for (Path p : s.sorted(Comparator.reverseOrder()).toList()) Files.deleteIfExists(p);
        }
    }

    static String slug(String name) {
        String s = Normalizer.normalize(name == null ? "" : name, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replace('đ', 'd').replace('Đ', 'D')
                .toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        if (s.isEmpty()) s = "du-an";
        return s.length() > 40 ? s.substring(0, 40).replaceAll("-$", "") : s;
    }
}

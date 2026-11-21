package studio.script;

import org.apache.poi.xwpf.usermodel.ParagraphAlignment;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFRun;

import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Xuất kịch bản (markdown của Writer Pipeline / kịch bản đầu vào) thành "Kịch bản.docx" như bộ giao của công ty.
 * Giữ nguyên chữ; chỉ đổi định dạng: # → tiêu đề phim, # EPISODE → tiêu đề tập, ## Scene → tiêu đề cảnh, **INT./EXT.** → dòng bối cảnh đậm,
 * dòng thoại **TÊN** (ghi chú) "lời" hoặc TÊN: lời → tên in đậm, > … → ghi chú nghiêng, --- → bỏ (ngắt trang trước mỗi tập).
 */
public final class ScriptDocx {
    private ScriptDocx() {}

    private static final Pattern W_LINE = Pattern.compile("^\\*\\*([A-Z][^*]*?)\\*\\*\\s*(\\([^)]*\\))?\\s*(.*)$");
    private static final Pattern O_LINE = Pattern.compile("^\\*\\*([A-Z][^*:]*?)(\\s*\\([^)]*\\))?:\\*\\*\\s*(.*)$");
    private static final Pattern PLAIN = Pattern.compile("^([A-Z][A-Z0-9 .'\\-]{1,30})(\\s*\\([^)]*\\))?:\\s+(.*)$");
    private static final Pattern BOLD = Pattern.compile("\\*\\*(.+?)\\*\\*");

    public static Path write(String markdown, String title, Path out) throws Exception {
        if (markdown == null || markdown.isBlank()) throw new IllegalStateException("chưa có kịch bản");
        try (XWPFDocument doc = new XWPFDocument()) {
            boolean first = true, firstEpisode = true;
            for (String raw : markdown.replace("\r\n", "\n").split("\n")) {
                String l = raw.strip();
                if (l.isEmpty() || l.equals("---")) continue;
                if (first && l.startsWith("# ") && !l.toUpperCase().startsWith("# EPISODE")) {
                    para(doc, l.substring(2), 18, true, false, ParagraphAlignment.CENTER, false);
                    first = false;
                    continue;
                }
                first = false;
                if (l.toUpperCase().startsWith("# EPISODE") || l.toUpperCase().startsWith("# EP") || l.toUpperCase().startsWith("## EPISODE")) {
                    para(doc, l.replaceFirst("^#+\\s*", ""), 15, true, false, ParagraphAlignment.LEFT, !firstEpisode);
                    firstEpisode = false;
                } else if (l.startsWith("## ")) {
                    para(doc, l.substring(3), 12.5, true, false, ParagraphAlignment.LEFT, false);
                } else if (l.startsWith("**INT") || l.startsWith("**EXT") || l.startsWith("**I/E")) {
                    para(doc, l.replace("**", ""), 11, true, false, ParagraphAlignment.LEFT, false);
                } else if (l.startsWith(">")) {
                    para(doc, l.replaceFirst("^>\\s*", ""), 10.5, false, true, ParagraphAlignment.LEFT, false);
                } else if (dialogue(doc, l)) {
                    // đã ghi
                } else {
                    para(doc, BOLD.matcher(l).replaceAll("$1"), 11, false, false, ParagraphAlignment.LEFT, false);
                }
            }
            Files.createDirectories(out.getParent());
            try (OutputStream os = Files.newOutputStream(out)) { doc.write(os); }
        }
        return out;
    }

    private static boolean dialogue(XWPFDocument doc, String l) {
        Matcher m = O_LINE.matcher(l);
        if (!m.matches()) m = W_LINE.matcher(l);
        if (!m.matches()) {
            m = PLAIN.matcher(l);
            if (!m.matches()) return false;
        }
        String name = m.group(1).strip(), note = m.group(2) == null ? "" : " " + m.group(2).strip(), line = m.group(3).strip();
        if (name.startsWith("Characters") || name.startsWith("Est")) return false;
        XWPFParagraph p = doc.createParagraph();
        p.setIndentationLeft(360);
        XWPFRun a = p.createRun();
        a.setBold(true);
        a.setFontSize(11);
        a.setText(name);
        XWPFRun b = p.createRun();
        b.setFontSize(11);
        b.setText(note + ": " + line);
        return true;
    }

    private static void para(XWPFDocument doc, String text, double size, boolean bold, boolean italic, ParagraphAlignment align, boolean pageBreak) {
        XWPFParagraph p = doc.createParagraph();
        p.setAlignment(align);
        p.setPageBreak(pageBreak);
        XWPFRun r = p.createRun();
        r.setText(text);
        r.setBold(bold);
        r.setItalic(italic);
        r.setFontSize(size);
    }
}

package studio.script;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import org.junit.jupiter.api.Test;

/** Video KB test2 (03/12/2026): nhóm không lời làm nhân vật có ảnh → bản sao và tráo mặt Walter. */
class CastGroupsTest {

    private static final String CHARS = """
            # Characters

            ## WALTER BROOKS — 64
            The volunteer coach.

            Id: CHAR-WALTER
            Aliases: WALTER, Walter
            Visual: A Black American man.

            ## UMPIRE — 58
            The home-plate umpire.

            Id: CHAR-UMPIRE
            Aliases: UMPIRE
            Visual: A man in umpire blacks.

            ## ASSISTANT — 30
            Brad's assistant.

            Id: CHAR-ASSISTANT
            Aliases: the assistant, Assistant
            Visual: A tall red-haired man.

            ## PARENT BOARD — 42
            The six board parents.

            Id: CHAR-PARENTBOARD
            Aliases: PARENT BOARD, the board
            Visual: Six parents.

            ## CROWD — 35
            About twenty parents and kids.

            Id: CHAR-CROWD
            Aliases: CROWD, the crowd
            Visual: Twenty people.
            """;

    @Test
    void silentGroupsAreDroppedIndividualsStay() {
        CastGroups.Result r = CastGroups.dropSilentGroups(CHARS, List.of("WALTER", "BRAD"));
        assertEquals(List.of("CHAR-PARENTBOARD", "CHAR-CROWD"), r.dropped().stream().map(CastGroups.Dropped::id).toList());
        assertTrue(r.text().contains("Id: CHAR-WALTER"));
        assertTrue(r.text().contains("Id: CHAR-UMPIRE"));
        assertTrue(r.text().contains("Id: CHAR-ASSISTANT"), "a single non-speaking person keeps a reference");
        assertFalse(r.text().contains("CHAR-CROWD"));
        assertFalse(r.text().contains("PARENT BOARD"));
        assertTrue(r.text().endsWith("Visual: A tall red-haired man.\n"));
    }

    @Test
    void aGroupWithLinesIsKept() {
        CastGroups.Result r = CastGroups.dropSilentGroups(CHARS, List.of("WALTER", "CROWD"));
        assertEquals(List.of("CHAR-PARENTBOARD"), r.dropped().stream().map(CastGroups.Dropped::id).toList());
        assertTrue(r.text().contains("Id: CHAR-CROWD"));
    }

    @Test
    void namesAreReadAsGroupsOnlyForGroupNouns() {
        assertTrue(CastGroups.isGroupName("EAGLES PLAYERS — 12"));
        assertTrue(CastGroups.isGroupName("Crowd — 35"));
        assertFalse(CastGroups.isGroupName("WALTER BROOKS — 64"));
        assertFalse(CastGroups.isGroupName("UMPIRE — 58"));
        assertFalse(CastGroups.isGroupName("BRAD'S ASSISTANT — 30"));
        assertFalse(CastGroups.isGroupName("DANNY KELLER — 12"));
    }

    @Test
    void crlfAndNoGroupsAreUntouched() {
        String crlf = CHARS.replace("\n", "\r\n");
        CastGroups.Result r = CastGroups.dropSilentGroups(crlf, List.of());
        assertTrue(r.text().contains("\r\n") && !r.text().replace("\r\n", "").contains("\n"));
        String plain = "# Characters\n\n## WALTER BROOKS — 64\nx\n\nId: CHAR-WALTER\n";
        assertEquals(plain, CastGroups.dropSilentGroups(plain, List.of()).text());
    }
}

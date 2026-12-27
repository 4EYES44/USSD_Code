package com.ussdcode.app.domain;

import org.junit.Test;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertTrue;

public class RecentsTest {
    private static final RecentTransfer BASE =
            new RecentTransfer("jawwalpay", "0599123456", "50", Catalogue.FRIEND);

    @Test
    public void putsNewestTransferFirst() {
        RecentTransfer next = new RecentTransfer(BASE.walletId, BASE.recipient, "20", BASE.recipientType);
        assertEquals(Arrays.asList(next, BASE), Recents.addRecent(Recents.addRecent(Collections.emptyList(), BASE), next));
    }

    @Test
    public void keepsLastTen() {
        List<RecentTransfer> list = new ArrayList<>();
        for (int amount = 1; amount <= Recents.MAX_RECENT + 2; amount++) {
            list = Recents.addRecent(list, new RecentTransfer(BASE.walletId, BASE.recipient, String.valueOf(amount), BASE.recipientType));
        }
        assertEquals(10, list.size());
        assertEquals(
                Arrays.asList("12", "11", "10", "9", "8", "7", "6", "5", "4", "3"),
                amounts(list));
    }

    @Test
    public void movesRepeatedTransferToTopWithoutDuplicating() {
        RecentTransfer other = new RecentTransfer(BASE.walletId, "0569000000", BASE.amount, BASE.recipientType);
        List<RecentTransfer> list = Recents.addRecent(Recents.addRecent(Collections.emptyList(), BASE), other);
        assertEquals(Arrays.asList(BASE, other), Recents.addRecent(list, new RecentTransfer(BASE.walletId, BASE.recipient, BASE.amount, BASE.recipientType)));
    }

    @Test
    public void differentFieldsAreSeparateEntries() {
        List<RecentTransfer> base = Collections.singletonList(BASE);
        assertNotEquals(base, Recents.addRecent(base, new RecentTransfer(BASE.walletId, "0569000000", BASE.amount, BASE.recipientType)));
        assertEquals(2, Recents.addRecent(base, new RecentTransfer(BASE.walletId, BASE.recipient, "51", BASE.recipientType)).size());
        assertEquals(2, Recents.addRecent(base, new RecentTransfer("palpay", BASE.recipient, BASE.amount, BASE.recipientType)).size());
        assertEquals(2, Recents.addRecent(base, new RecentTransfer(BASE.walletId, BASE.recipient, BASE.amount, Catalogue.MERCHANT)).size());
    }

    @Test
    public void removesOneAndKeepsOrder() {
        RecentTransfer first = new RecentTransfer(BASE.walletId, BASE.recipient, "1", BASE.recipientType);
        RecentTransfer last = new RecentTransfer(BASE.walletId, BASE.recipient, "3", BASE.recipientType);
        assertEquals(
                Arrays.asList(first, last),
                Recents.removeRecent(Arrays.asList(first, BASE, last), new RecentTransfer(BASE.walletId, BASE.recipient, BASE.amount, BASE.recipientType)));
    }

    @Test
    public void clearsList() {
        assertEquals(Collections.emptyList(), Recents.clearRecent());
    }

    @Test
    public void readsBackSavedList() {
        List<RecentTransfer> list = Recents.addRecent(
                Collections.singletonList(BASE),
                new RecentTransfer("palpay", "0569000000", "5", null));
        assertEquals(list, Recents.parseRecent(Recents.toJson(list)));
    }

    @Test
    public void readsInvalidJsonAsEmpty() {
        for (String json : new String[] {null, "", "not json", "{}", "5", "[null, 1, \"x\"]"}) {
            assertEquals(Collections.emptyList(), Recents.parseRecent(json));
        }
    }

    @Test
    public void dropsUnusableEntries() {
        String json =
                "[{\"walletId\":\"gone\",\"recipient\":\"0599123456\",\"amount\":\"50\"},"
                        + "{\"walletId\":\"jawwalpay\",\"recipient\":\"0599123456\",\"amount\":50},"
                        + "{\"walletId\":\"jawwalpay\",\"recipient\":\"0599123456\",\"amount\":\"50\",\"recipientType\":\"shop\"},"
                        + "{\"walletId\":\"jawwalpay\",\"recipient\":\"0599123456\",\"amount\":\"50\",\"recipientType\":\"friend\"}]";
        assertEquals(Collections.singletonList(BASE), Recents.parseRecent(json));
    }

    @Test
    public void ignoresExtraFieldsSuchAsPin() {
        String json = "[{\"walletId\":\"jawwalpay\",\"recipient\":\"0599123456\",\"amount\":\"50\",\"recipientType\":\"friend\",\"pin\":\"1234\"}]";
        RecentTransfer parsed = Recents.parseRecent(json).get(0);
        assertEquals(BASE, parsed);
    }

    private static List<String> amounts(List<RecentTransfer> list) {
        List<String> result = new ArrayList<>();
        for (RecentTransfer transfer : list) {
            result.add(transfer.amount);
        }
        return result;
    }
}

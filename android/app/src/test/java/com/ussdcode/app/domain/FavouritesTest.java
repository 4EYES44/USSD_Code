package com.ussdcode.app.domain;

import org.junit.Test;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

public class FavouritesTest {
    private static final Favourite ALI = new Favourite("علي", "0599123456");
    private static final Favourite SARA = new Favourite("سارة", "0569000000");

    @Test
    public void addsAtTheEndSoOrderIsKept() {
        assertEquals(Arrays.asList(ALI, SARA), Favourites.addFavourite(Favourites.addFavourite(Collections.emptyList(), ALI), SARA));
    }

    @Test
    public void trimsNameAndKeepsKnownFieldsOnly() {
        Favourite noisy = new Favourite("  علي ", "0599123456");
        assertEquals(Collections.singletonList(ALI), Favourites.addFavourite(Collections.emptyList(), noisy));
    }

    @Test
    public void neverSavesSameNumberTwice() {
        assertEquals(Collections.singletonList(ALI), Favourites.addFavourite(Collections.singletonList(ALI), new Favourite("آخر", ALI.recipient)));
    }

    @Test
    public void findsFavouriteByNumber() {
        assertEquals(SARA, Favourites.findFavourite(Arrays.asList(ALI, SARA), SARA.recipient));
        assertNull(Favourites.findFavourite(Collections.singletonList(ALI), SARA.recipient));
    }

    @Test
    public void editsNameAndNumberInPlace() {
        Favourite changed = new Favourite("علي الكبير", "0599000000");
        assertEquals(Arrays.asList(changed, SARA), Favourites.updateFavourite(Arrays.asList(ALI, SARA), ALI.recipient, changed));
    }

    @Test
    public void refusesEditTakingAnotherFavouritesNumber() {
        Favourite clash = new Favourite(ALI.name, SARA.recipient);
        assertEquals(Arrays.asList(ALI, SARA), Favourites.updateFavourite(Arrays.asList(ALI, SARA), ALI.recipient, clash));
    }

    @Test
    public void removesByNumber() {
        assertEquals(Collections.singletonList(SARA), Favourites.removeFavourite(Arrays.asList(ALI, SARA), ALI.recipient));
    }

    @Test
    public void validatesNameAndNumber() {
        String[][] cases = {
            {"علي", "0599123456", null, null},
            {"", "0599123456", "الاسم مطلوب", null},
            {"   ", "", "الاسم مطلوب", Validation.RECIPIENT_REQUIRED},
            {"علي", "0699123456", null, Validation.RECIPIENT_FORMAT},
        };
        for (String[] item : cases) {
            FavouriteValidation result = Favourites.validateFavourite(item[0], item[1]);
            assertEquals(item[0] + "/" + item[1], item[2], result.name);
            assertEquals(item[0] + "/" + item[1], item[3], result.recipient);
            boolean valid = item[2] == null && item[3] == null;
            assertEquals(valid, result.valid);
        }
    }

    @Test
    public void readsBackSavedList() {
        String json = Favourites.toJson(Arrays.asList(ALI, SARA));
        assertEquals(Arrays.asList(ALI, SARA), Favourites.parseFavourites(json));
    }

    @Test
    public void readsInvalidJsonAsEmpty() {
        for (String json : new String[] {null, "", "not json", "{}", "5", "[null, 1, \"x\"]"}) {
            assertEquals(Collections.emptyList(), Favourites.parseFavourites(json));
        }
    }

    @Test
    public void dropsUnusableEntriesAndRepeats() {
        String json =
                "[{\"name\":\"\",\"recipient\":\"0599123456\"},"
                        + "{\"name\":\"علي\",\"recipient\":\"123\"},"
                        + "{\"name\":5,\"recipient\":\"0599123456\"},"
                        + "{\"name\":\"علي\",\"recipient\":\"0599123456\"},"
                        + "{\"name\":\"مكرر\",\"recipient\":\"0599123456\"},"
                        + "{\"name\":\"سارة\",\"recipient\":\"0569000000\"}]";
        assertEquals(Arrays.asList(ALI, SARA), Favourites.parseFavourites(json));
    }
}

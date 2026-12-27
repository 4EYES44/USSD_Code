package com.ussdcode.app.domain;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

public final class Favourites {
    private static final String NAME_REQUIRED = "الاسم مطلوب";

    private Favourites() {}

    public static FavouriteValidation validateFavourite(String name, String recipient) {
        String nameError = name.trim().isEmpty() ? NAME_REQUIRED : null;
        String recipientError = Validation.recipientError(recipient);
        boolean valid = nameError == null && recipientError == null;
        return new FavouriteValidation(nameError, recipientError, valid);
    }

    private static Favourite toFavourite(String name, String recipient) {
        return new Favourite(name.trim(), recipient);
    }

    public static Favourite findFavourite(List<Favourite> list, String recipient) {
        for (Favourite favourite : list) {
            if (favourite.recipient.equals(recipient)) {
                return favourite;
            }
        }
        return null;
    }

    /** Leaves the list alone when the number is already saved. */
    public static List<Favourite> addFavourite(List<Favourite> list, Favourite favourite) {
        List<Favourite> next = new ArrayList<>(list);
        if (findFavourite(list, favourite.recipient) == null) {
            next.add(toFavourite(favourite.name, favourite.recipient));
        }
        return next;
    }

    /**
     * Replaces the favourite saved under {@code recipient}. Leaves the list alone when the
     * new number belongs to another favourite.
     */
    public static List<Favourite> updateFavourite(
            List<Favourite> list, String recipient, Favourite favourite) {
        boolean taken =
                !favourite.recipient.equals(recipient)
                        && findFavourite(list, favourite.recipient) != null;
        List<Favourite> next = new ArrayList<>(list.size());
        for (Favourite item : list) {
            if (!taken && item.recipient.equals(recipient)) {
                next.add(toFavourite(favourite.name, favourite.recipient));
            } else {
                next.add(item);
            }
        }
        return next;
    }

    public static List<Favourite> removeFavourite(List<Favourite> list, String recipient) {
        List<Favourite> next = new ArrayList<>();
        for (Favourite item : list) {
            if (!item.recipient.equals(recipient)) {
                next.add(item);
            }
        }
        return next;
    }

    /** Reads a saved list, dropping anything this version of the app cannot use. */
    public static List<Favourite> parseFavourites(String json) {
        List<Favourite> result = new ArrayList<>();
        if (json == null) {
            return result;
        }
        try {
            JSONArray saved = new JSONArray(json);
            for (int i = 0; i < saved.length(); i++) {
                Object raw = saved.opt(i);
                if (!(raw instanceof JSONObject)) {
                    continue;
                }
                JSONObject entry = (JSONObject) raw;
                Object name = entry.opt("name");
                Object recipient = entry.opt("recipient");
                if (!(name instanceof String) || !(recipient instanceof String)) {
                    continue;
                }
                String cleanName = (String) name;
                String cleanRecipient = (String) recipient;
                if (!validateFavourite(cleanName, cleanRecipient).valid) {
                    continue;
                }
                result = addFavourite(result, new Favourite(cleanName, cleanRecipient));
            }
        } catch (JSONException exception) {
            return new ArrayList<>();
        }
        return result;
    }

    public static String toJson(List<Favourite> list) {
        JSONArray array = new JSONArray();
        for (Favourite favourite : list) {
            try {
                JSONObject object = new JSONObject();
                object.put("name", favourite.name);
                object.put("recipient", favourite.recipient);
                array.put(object);
            } catch (JSONException ignored) {
                // Strings cannot fail to be added to a JSONObject.
            }
        }
        return array.toString();
    }
}

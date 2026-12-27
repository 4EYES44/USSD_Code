package com.ussdcode.app.domain;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

public final class Recents {
    public static final int MAX_RECENT = 10;

    private Recents() {}

    public static boolean sameTransfer(RecentTransfer a, RecentTransfer b) {
        return a.walletId.equals(b.walletId)
                && a.recipient.equals(b.recipient)
                && a.amount.equals(b.amount)
                && java.util.Objects.equals(a.recipientType, b.recipientType);
    }

    /** Copies known fields only, so anything else (a PIN) never gets in. */
    private static RecentTransfer toEntry(RecentTransfer source) {
        return new RecentTransfer(
                source.walletId, source.recipient, source.amount, source.recipientType);
    }

    /** Newest first. Sending the same transfer again moves it to the top. */
    public static List<RecentTransfer> addRecent(
            List<RecentTransfer> list, RecentTransfer transfer) {
        List<RecentTransfer> next = new ArrayList<>();
        next.add(toEntry(transfer));
        for (RecentTransfer item : list) {
            if (!sameTransfer(item, transfer)) {
                next.add(item);
            }
        }
        if (next.size() > MAX_RECENT) {
            next = new ArrayList<>(next.subList(0, MAX_RECENT));
        }
        return next;
    }

    public static List<RecentTransfer> removeRecent(
            List<RecentTransfer> list, RecentTransfer transfer) {
        List<RecentTransfer> next = new ArrayList<>();
        for (RecentTransfer item : list) {
            if (!sameTransfer(item, transfer)) {
                next.add(item);
            }
        }
        return next;
    }

    public static List<RecentTransfer> clearRecent() {
        return new ArrayList<>();
    }

    /** Reads a saved list, dropping anything this version of the app cannot use. */
    public static List<RecentTransfer> parseRecent(String json) {
        List<RecentTransfer> result = new ArrayList<>();
        if (json == null) {
            return result;
        }
        try {
            JSONArray saved = new JSONArray(json);
            for (int i = 0; i < saved.length() && result.size() < MAX_RECENT; i++) {
                Object raw = saved.opt(i);
                if (!(raw instanceof JSONObject)) {
                    continue;
                }
                JSONObject entry = (JSONObject) raw;
                Object walletId = entry.opt("walletId");
                Object recipient = entry.opt("recipient");
                Object amount = entry.opt("amount");
                if (!(walletId instanceof String)
                        || !(recipient instanceof String)
                        || !(amount instanceof String)
                        || Catalogue.byId((String) walletId) == null) {
                    continue;
                }
                String recipientType = null;
                if (entry.has("recipientType")) {
                    Object rawType = entry.opt("recipientType");
                    if (!(rawType instanceof String)) {
                        continue;
                    }
                    String type = (String) rawType;
                    if (!Catalogue.FRIEND.equals(type) && !Catalogue.MERCHANT.equals(type)) {
                        continue;
                    }
                    recipientType = type;
                }
                result.add(
                        new RecentTransfer(
                                (String) walletId,
                                (String) recipient,
                                (String) amount,
                                recipientType));
            }
        } catch (JSONException exception) {
            return new ArrayList<>();
        }
        return result;
    }

    public static String toJson(List<RecentTransfer> list) {
        JSONArray array = new JSONArray();
        for (RecentTransfer transfer : list) {
            try {
                JSONObject object = new JSONObject();
                object.put("walletId", transfer.walletId);
                object.put("recipient", transfer.recipient);
                object.put("amount", transfer.amount);
                if (transfer.recipientType != null) {
                    object.put("recipientType", transfer.recipientType);
                }
                array.put(object);
            } catch (JSONException ignored) {
                // Strings cannot fail to be added to a JSONObject.
            }
        }
        return array.toString();
    }
}

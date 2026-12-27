package com.ussdcode.app;

import android.content.Context;
import android.content.SharedPreferences;

import com.ussdcode.app.domain.Favourite;
import com.ussdcode.app.domain.Favourites;
import com.ussdcode.app.domain.RecentTransfer;
import com.ussdcode.app.domain.Recents;

import java.util.ArrayList;
import java.util.List;

/** Lists kept on the device. Reading and writing never get in the way of a transfer. */
final class Store {
    private static final String PREFS = "ussd_store";
    private static final String FAVOURITES_KEY = "favourites";
    private static final String RECENT_KEY = "recent-transfers";

    private final SharedPreferences prefs;

    Store(Context context) {
        prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    List<Favourite> loadFavourites() {
        try {
            return Favourites.parseFavourites(prefs.getString(FAVOURITES_KEY, null));
        } catch (RuntimeException exception) {
            return new ArrayList<>();
        }
    }

    void saveFavourites(List<Favourite> list) {
        try {
            prefs.edit().putString(FAVOURITES_KEY, Favourites.toJson(list)).commit();
        } catch (RuntimeException ignored) {
            // The list stays usable until the app closes.
        }
    }

    List<RecentTransfer> loadRecent() {
        try {
            return Recents.parseRecent(prefs.getString(RECENT_KEY, null));
        } catch (RuntimeException exception) {
            return new ArrayList<>();
        }
    }

    void saveRecent(List<RecentTransfer> list) {
        try {
            prefs.edit().putString(RECENT_KEY, Recents.toJson(list)).commit();
        } catch (RuntimeException ignored) {
            // The list stays usable until the app closes.
        }
    }
}

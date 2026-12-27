package com.ussdcode.app.domain;

public final class FavouriteValidation {
    public final String name;
    public final String recipient;
    public final boolean valid;

    FavouriteValidation(String name, String recipient, boolean valid) {
        this.name = name;
        this.recipient = recipient;
        this.valid = valid;
    }
}

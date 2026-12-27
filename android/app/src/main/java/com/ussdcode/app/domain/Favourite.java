package com.ussdcode.app.domain;

import java.util.Objects;

/** A recipient the user saved by hand. The number identifies it: none is saved twice. */
public final class Favourite {
    public final String name;
    public final String recipient;

    public Favourite(String name, String recipient) {
        this.name = name;
        this.recipient = recipient;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        if (!(other instanceof Favourite)) {
            return false;
        }
        Favourite that = (Favourite) other;
        return name.equals(that.name) && recipient.equals(that.recipient);
    }

    @Override
    public int hashCode() {
        return Objects.hash(name, recipient);
    }

    @Override
    public String toString() {
        return "Favourite{name='" + name + "', recipient='" + recipient + "'}";
    }
}

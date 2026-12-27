package com.ussdcode.app.domain;

/** A mobile-money wallet and the USSD pattern it dials. */
public final class Wallet {
    public final String id;
    public final String name;
    public final int logoRes;
    public final boolean needsPin;
    public final boolean hasRecipientType;
    /** Brand colour as an ARGB int. */
    public final int color;
    public final String pattern;
    /** Null when the wallet has no balance-enquiry code. */
    public final String balancePattern;

    public Wallet(
            String id,
            String name,
            int logoRes,
            boolean needsPin,
            boolean hasRecipientType,
            int color,
            String pattern,
            String balancePattern) {
        this.id = id;
        this.name = name;
        this.logoRes = logoRes;
        this.needsPin = needsPin;
        this.hasRecipientType = hasRecipientType;
        this.color = color;
        this.pattern = pattern;
        this.balancePattern = balancePattern;
    }
}

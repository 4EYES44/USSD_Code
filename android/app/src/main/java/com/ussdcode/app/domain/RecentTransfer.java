package com.ussdcode.app.domain;

import java.util.Objects;

/** A transfer the user started earlier. It has no PIN field, so a PIN cannot be kept. */
public final class RecentTransfer {
    public final String walletId;
    public final String recipient;
    public final String amount;
    /** "friend", "merchant", or null. */
    public final String recipientType;

    public RecentTransfer(String walletId, String recipient, String amount, String recipientType) {
        this.walletId = walletId;
        this.recipient = recipient;
        this.amount = amount;
        this.recipientType = recipientType;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        if (!(other instanceof RecentTransfer)) {
            return false;
        }
        RecentTransfer that = (RecentTransfer) other;
        return walletId.equals(that.walletId)
                && recipient.equals(that.recipient)
                && amount.equals(that.amount)
                && Objects.equals(recipientType, that.recipientType);
    }

    @Override
    public int hashCode() {
        return Objects.hash(walletId, recipient, amount, recipientType);
    }
}

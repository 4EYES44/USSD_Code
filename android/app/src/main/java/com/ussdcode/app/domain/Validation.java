package com.ussdcode.app.domain;

import java.util.regex.Pattern;

public final class Validation {
    public static final String RECIPIENT_REQUIRED = "رقم المستلم مطلوب";
    public static final String RECIPIENT_FORMAT = "يجب أن يتكون من 10 أرقام ويبدأ بـ 05";
    public static final String AMOUNT_REQUIRED = "المبلغ مطلوب";
    public static final String AMOUNT_INVALID = "يجب أن يكون المبلغ أكبر من صفر";
    public static final String PIN_REQUIRED = "الرقم السري مطلوب";

    private static final Pattern RECIPIENT_PATTERN = Pattern.compile("^05\\d{8}$");
    private static final Pattern AMOUNT_PATTERN = Pattern.compile("^\\d+$");

    private Validation() {}

    public static String digitsOnly(String text) {
        StringBuilder digits = new StringBuilder(text.length());
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c >= 0x0660 && c <= 0x0669) {
                digits.append((char) ('0' + (c - 0x0660)));
            } else if (c >= '0' && c <= '9') {
                digits.append(c);
            }
        }
        return digits.toString();
    }

    public static boolean recipientJustCompleted(String previous, String next) {
        return !RECIPIENT_PATTERN.matcher(previous).matches()
                && RECIPIENT_PATTERN.matcher(next).matches();
    }

    public static String recipientError(String recipient) {
        if (recipient.isEmpty()) {
            return RECIPIENT_REQUIRED;
        }
        if (!RECIPIENT_PATTERN.matcher(recipient).matches()) {
            return RECIPIENT_FORMAT;
        }
        return null;
    }

    public static String amountError(String amount) {
        if (amount.isEmpty()) {
            return AMOUNT_REQUIRED;
        }
        if (!AMOUNT_PATTERN.matcher(amount).matches() || !hasNonZeroDigit(amount)) {
            return AMOUNT_INVALID;
        }
        return null;
    }

    private static boolean hasNonZeroDigit(String amount) {
        for (int i = 0; i < amount.length(); i++) {
            char c = amount.charAt(i);
            if (c >= '1' && c <= '9') {
                return true;
            }
        }
        return false;
    }

    public static String pinError(String pin) {
        return pin.isEmpty() ? PIN_REQUIRED : null;
    }

    public static TransferValidation validateTransfer(
            Wallet wallet, String recipient, String amount, String pin) {
        String recipientError = recipientError(recipient);
        String amountError = amountError(amount);
        String pinError = wallet.needsPin ? pinError(pin) : null;
        boolean valid = recipientError == null && amountError == null && pinError == null;
        return new TransferValidation(recipientError, amountError, pinError, valid);
    }

    public static final class TransferValidation {
        public final String recipient;
        public final String amount;
        public final String pin;
        public final boolean valid;

        TransferValidation(String recipient, String amount, String pin, boolean valid) {
            this.recipient = recipient;
            this.amount = amount;
            this.pin = pin;
            this.valid = valid;
        }
    }
}

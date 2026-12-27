package com.ussdcode.app.domain;

import java.util.regex.Pattern;

public final class Phone {
    // 970 / 972 country code, with or without 00, before a mobile number. Some people
    // also keep the local 0 after the code (+970 059...).
    private static final Pattern COUNTRY_CODE =
            Pattern.compile("^(?:00)?97[02]0?(?=5)");

    private Phone() {}

    /** Turns a number as written in a contact into the local 05xxxxxxxx form. */
    public static String normalisePhone(String raw) {
        return COUNTRY_CODE.matcher(Validation.digitsOnly(raw)).replaceFirst("0");
    }
}

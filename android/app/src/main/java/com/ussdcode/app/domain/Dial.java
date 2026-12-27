package com.ussdcode.app.domain;

public final class Dial {
    private Dial() {}

    /** Android drops everything after a raw # in a tel: URL. */
    public static String ussdTelUrl(String code) {
        return "tel:" + code.replace("#", "%23");
    }
}

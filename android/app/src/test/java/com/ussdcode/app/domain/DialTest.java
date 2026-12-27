package com.ussdcode.app.domain;

import org.junit.Test;

import static org.junit.Assert.assertEquals;

public class DialTest {
    @Test
    public void encodesHashSoBalanceCodeSurvivesTelUrl() {
        assertEquals("tel:*110*3%23", Dial.ussdTelUrl("*110*3#"));
    }
}

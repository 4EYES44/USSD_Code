package com.ussdcode.app.domain;

import org.junit.Test;

import static org.junit.Assert.assertEquals;

public class PhoneTest {
    @Test
    public void normalisesContactNumbers() {
        String[][] cases = {
            {"0599123456", "0599123456"},
            {"0599 123 456", "0599123456"},
            {"059-912-3456", "0599123456"},
            {"(059) 912.3456", "0599123456"},
            {"+970 59 912 3456", "0599123456"},
            {"00970599123456", "0599123456"},
            {"970599123456", "0599123456"},
            {"+972-56-912-3456", "0569123456"},
            {"00972 56 912 3456", "0569123456"},
            {"972569123456", "0569123456"},
            {"+970 0599 123 456", "0599123456"},
            {"\u200E+970\u00A059\u00A0912\u00A03456\u200F", "0599123456"},
            {"٠٥٩٩١٢٣٤٥٦", "0599123456"},
        };
        for (String[] item : cases) {
            assertEquals(item[0], item[1], Phone.normalisePhone(item[0]));
        }
    }

    @Test
    public void leavesOtherNumbersAsBareDigits() {
        String[][] cases = {
            {"+970 2 298 7654", "97022987654"},
            {"+1 (212) 555-0100", "12125550100"},
            {"059912345", "059912345"},
            {"", ""},
        };
        for (String[] item : cases) {
            assertEquals(item[0], item[1], Phone.normalisePhone(item[0]));
        }
    }
}

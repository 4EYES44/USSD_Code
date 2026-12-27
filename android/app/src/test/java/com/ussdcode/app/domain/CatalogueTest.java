package com.ussdcode.app.domain;

import org.junit.Test;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

public class CatalogueTest {
    @Test
    public void jawwalPayTransfersBuildTheDialCode() {
        assertEquals(
                "*110*1*0599123456*50*1234#",
                Catalogue.buildUssdCode(
                        Catalogue.JAWWALPAY,
                        "0599123456",
                        "50",
                        "1234",
                        Catalogue.FRIEND));
        assertEquals(
                "*110*2*0599123456*50*1234#",
                Catalogue.buildUssdCode(
                        Catalogue.JAWWALPAY,
                        "0599123456",
                        "50",
                        "1234",
                        Catalogue.MERCHANT));
    }

    @Test
    public void palPayTransfersBuildTheDialCode() {
        assertEquals(
                "*370*1*1*0599123456*50#",
                Catalogue.buildUssdCode(
                        Catalogue.PALPAY,
                        "0599123456",
                        "50",
                        null,
                        Catalogue.FRIEND));
        assertEquals(
                "*370*2*1*0599123456*50#",
                Catalogue.buildUssdCode(
                        Catalogue.PALPAY,
                        "0599123456",
                        "50",
                        null,
                        Catalogue.MERCHANT));
    }

    @Test
    public void balanceCodes() {
        assertEquals("*110*3#", Catalogue.buildBalanceCode(Catalogue.JAWWALPAY));
        assertNull(Catalogue.buildBalanceCode(Catalogue.PALPAY));
    }
}

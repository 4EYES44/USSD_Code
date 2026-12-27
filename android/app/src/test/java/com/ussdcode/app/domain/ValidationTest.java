package com.ussdcode.app.domain;

import org.junit.Test;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

public class ValidationTest {
    private static void assertTransferValid(String recipient, String amount, String pin) {
        Validation.TransferValidation result =
                Validation.validateTransfer(Catalogue.JAWWALPAY, recipient, amount, pin);
        assertTrue(result.valid);
        assertNull(result.recipient);
        assertNull(result.amount);
        assertNull(result.pin);
    }

    @Test
    public void completeJawwalPayTransferIsValid() {
        assertTransferValid("0599123456", "50", "1234");
        assertTrue(
                Validation.validateTransfer(
                                Catalogue.PALPAY, "0599123456", "50", "")
                        .valid);
    }

    @Test
    public void rejectedRecipients() {
        String[][] cases = {
            {"", Validation.RECIPIENT_REQUIRED},
            {"059912345", Validation.RECIPIENT_FORMAT},
            {"05991234567", Validation.RECIPIENT_FORMAT},
            {"0699123456", Validation.RECIPIENT_FORMAT},
            {"05ab123456", Validation.RECIPIENT_FORMAT},
        };
        for (String[] item : cases) {
            Validation.TransferValidation result =
                    Validation.validateTransfer(
                            Catalogue.JAWWALPAY, item[0], "50", "1234");
            assertEquals(item[1], result.recipient);
            assertFalse(result.valid);
        }
    }

    @Test
    public void rejectedAmounts() {
        String[][] cases = {
            {"", Validation.AMOUNT_REQUIRED},
            {"0", Validation.AMOUNT_INVALID},
            {"00", Validation.AMOUNT_INVALID},
            {"0.0", Validation.AMOUNT_INVALID},
            {"abc", Validation.AMOUNT_INVALID},
            {"1.2.3", Validation.AMOUNT_INVALID},
            {".5", Validation.AMOUNT_INVALID},
            {"1.", Validation.AMOUNT_INVALID},
            {"0.5", Validation.AMOUNT_INVALID},
            {"10.25", Validation.AMOUNT_INVALID},
        };
        for (String[] item : cases) {
            Validation.TransferValidation result =
                    Validation.validateTransfer(
                            Catalogue.PALPAY, "0599123456", item[0], "");
            assertEquals(item[1], result.amount);
            assertFalse(result.valid);
        }
    }

    @Test
    public void acceptedAmounts() {
        for (String amount : new String[] {"1", "50", "007"}) {
            Validation.TransferValidation result =
                    Validation.validateTransfer(
                            Catalogue.PALPAY, "0599123456", amount, "");
            assertNull(result.amount);
            assertTrue(result.valid);
        }
    }

    @Test
    public void digitsOnlyKeepsDigitsAndConvertsArabicIndic() {
        assertEquals("0599123", Validation.digitsOnly("05-99 12.3"));
        assertEquals("505", Validation.digitsOnly("٥٠.٥"));
    }

    @Test
    public void recipientJustCompleted() {
        assertTrue(Validation.recipientJustCompleted("059912345", "0599123456"));
        assertTrue(Validation.recipientJustCompleted("", "0599123456"));
        assertFalse(Validation.recipientJustCompleted("0599123456", "0599123456"));
        assertFalse(Validation.recipientJustCompleted("069912345", "0699123456"));
        assertFalse(Validation.recipientJustCompleted("0599123456", "059912345"));
    }

    @Test
    public void jawwalPayRejectsMissingPin() {
        Validation.TransferValidation result =
                Validation.validateTransfer(
                        Catalogue.JAWWALPAY, "0599123456", "50", "");
        assertEquals(Validation.PIN_REQUIRED, result.pin);
        assertFalse(result.valid);
    }

    @Test
    public void invalidFieldsAreReportedTogether() {
        Validation.TransferValidation result =
                Validation.validateTransfer(Catalogue.JAWWALPAY, "", "0", "");
        assertEquals(Validation.RECIPIENT_REQUIRED, result.recipient);
        assertEquals(Validation.AMOUNT_INVALID, result.amount);
        assertEquals(Validation.PIN_REQUIRED, result.pin);
        assertFalse(result.valid);
    }
}

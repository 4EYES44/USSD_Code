package com.ussdcode.app.domain;

import com.ussdcode.app.R;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public final class Catalogue {
    public static final String FRIEND = "friend";
    public static final String MERCHANT = "merchant";

    public static final Wallet JAWWALPAY = new Wallet(
            "jawwalpay",
            "جوال باي",
            R.drawable.wallet_jawwalpay,
            true,
            true,
            0xFF146C43,
            "*110*{type}*{recipient}*{amount}*{PIN}#",
            "*110*3#");

    public static final Wallet PALPAY = new Wallet(
            "palpay",
            "بال باي",
            R.drawable.wallet_palpay,
            false,
            true,
            0xFF6A2C91,
            "*370*{type}*1*{recipient}*{amount}#",
            null);

    public static final List<Wallet> WALLETS =
            Collections.unmodifiableList(Arrays.asList(JAWWALPAY, PALPAY));

    private Catalogue() {}

    public static Wallet byId(String id) {
        for (Wallet wallet : WALLETS) {
            if (wallet.id.equals(id)) {
                return wallet;
            }
        }
        return null;
    }

    public static String buildBalanceCode(Wallet wallet) {
        return wallet.balancePattern;
    }

    public static String buildUssdCode(
            Wallet wallet, String recipient, String amount, String pin, String recipientType) {
        String type = "";
        if (FRIEND.equals(recipientType)) {
            type = "1";
        } else if (MERCHANT.equals(recipientType)) {
            type = "2";
        }

        return wallet.pattern
                .replace("{type}", type)
                .replace("{recipient}", recipient)
                .replace("{amount}", amount)
                .replace("{PIN}", pin == null ? "" : pin);
    }
}

package com.ussdcode.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Dialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.ContactsContract;
import android.text.Editable;
import android.text.InputFilter;
import android.text.InputType;
import android.text.TextWatcher;
import android.text.method.PasswordTransformationMethod;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.animation.AnimationUtils;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import com.ussdcode.app.domain.Catalogue;
import com.ussdcode.app.domain.Dial;
import com.ussdcode.app.domain.Favourite;
import com.ussdcode.app.domain.FavouriteValidation;
import com.ussdcode.app.domain.Favourites;
import com.ussdcode.app.domain.Phone;
import com.ussdcode.app.domain.RecentTransfer;
import com.ussdcode.app.domain.Recents;
import com.ussdcode.app.domain.Validation;
import com.ussdcode.app.domain.Wallet;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String APP_NAME = "USSD Code";
    private static final int REQ_PICK_CONTACT = 1001;
    private static final int COLOR_BACKDROP = 0x66000000;

    private enum Field {
        RECIPIENT,
        AMOUNT,
        PIN
    }

    private enum SheetMode {
        RECENT,
        FAVOURITES
    }

    private enum PickerTarget {
        MAIN,
        FORM
    }

    private static final class WalletCard {
        final FrameLayout view;
        final GradientDrawable background;
        final View badge;

        WalletCard(FrameLayout view, GradientDrawable background, View badge) {
            this.view = view;
            this.background = background;
            this.badge = badge;
        }
    }

    private static final class FieldBox {
        Field field;
        LinearLayout group;
        LinearLayout box;
        GradientDrawable background;
        EditText input;
        TextView error;
        ImageView trailing;
    }

    private static final class FormField {
        LinearLayout group;
        LinearLayout box;
        GradientDrawable background;
        EditText input;
        TextView error;
    }

    private static final class FavouriteDraft {
        final String name;
        final String recipient;
        final String editing;

        FavouriteDraft(String name, String recipient, String editing) {
            this.name = name;
            this.recipient = recipient;
            this.editing = editing;
        }
    }

    private Store store;
    private List<Favourite> favourites = new ArrayList<>();
    private List<RecentTransfer> recents = new ArrayList<>();
    private Wallet wallet = Catalogue.WALLETS.get(0);
    private String recipientType = Catalogue.FRIEND;

    private boolean recipientTouched;
    private boolean amountTouched;
    private boolean pinTouched;
    private Field focusedField;
    private boolean pinVisible;
    private boolean updatingFields;
    private boolean suppressPinBlur;
    private boolean ignorePinBlurAfterSend;
    private boolean focusAmountAfterPick;
    private boolean focusFormNameAfterFocus;
    private OnBackInvokedCallback sheetBackCallback;
    private String lastRecipientText = "";

    private FrameLayout root;
    private LinearLayout mainContainer;
    private ScrollView scroll;
    private LinearLayout content;
    private final Map<String, WalletCard> walletCards = new LinkedHashMap<>();
    private FieldBox recipientField;
    private FieldBox amountField;
    private FieldBox pinField;
    private LinearLayout toggle;
    private Button segmentFriend;
    private Button segmentMerchant;
    private GradientDrawable segmentFriendBackground;
    private GradientDrawable segmentMerchantBackground;
    private TextView preview;
    private Button sendButton;
    private GradientDrawable sendBackground;
    private Button balanceButton;
    private View sendBalanceSpacer;

    private int systemTop;
    private int systemBottom;
    private int imeBottom;
    private boolean keyboardOpen;

    private PickerTarget pickerTarget;

    private Dialog sheetDialog;
    private FrameLayout sheetRoot;
    private LinearLayout sheetContainer;
    private LinearLayout sheetHeader;
    private MaxHeightScrollView sheetScroll;
    private LinearLayout sheetContent;
    private SheetMode openSheet;
    private FavouriteDraft draft;
    private boolean sheetOpening;
    private FormField formNameField;
    private FormField formRecipientField;
    private boolean formSubmitted;
    private boolean focusFormNamePending;
    private int sheetNavBottom;
    private int sheetImeBottom;

    @Override
    protected void attachBaseContext(Context newBase) {
        Configuration configuration = new Configuration(newBase.getResources().getConfiguration());
        configuration.setLayoutDirection(new Locale("ar"));
        super.attachBaseContext(newBase.createConfigurationContext(configuration));
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setupWindow();
        store = new Store(this);
        favourites = store.loadFavourites();
        recents = store.loadRecent();
        buildMainView();
        setContentView(root);
        installInsetsListener();
        updateMainState();
        root.requestApplyInsets();
    }

    @Override
    protected void onResume() {
        super.onResume();
        ignorePinBlurAfterSend = false;
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && focusAmountAfterPick) {
            focusAmountAfterPickNow();
        }
    }

    private void focusAmountAfterPickNow() {
        focusAmountAfterPick = false;
        if (sheetOpening) {
            return;
        }
        amountField.input.post(
                () -> {
                    if (sheetOpening) {
                        return;
                    }
                    amountField.input.requestFocus();
                    InputMethodManager imm =
                            (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
                    if (imm != null) {
                        imm.showSoftInput(amountField.input, InputMethodManager.SHOW_IMPLICIT);
                    }
                });
    }

    @Override
    protected void onDestroy() {
        if (sheetDialog != null) {
            sheetDialog.setOnDismissListener(null);
            sheetDialog.dismiss();
            sheetDialog = null;
        }
        super.onDestroy();
    }

    private void setupWindow() {
        Window window = getWindow();
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
        } else {
            window.getDecorView()
                    .setSystemUiVisibility(
                            View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
        if (Build.VERSION.SDK_INT >= 29) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
        applyLightSystemBars(window.getDecorView());
    }

    private void applyLightSystemBars(View decor) {
        int flags = decor.getSystemUiVisibility();
        flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        decor.setSystemUiVisibility(flags);
    }

    private void installInsetsListener() {
        root.setOnApplyWindowInsetsListener(
                (view, insets) -> {
                    if (Build.VERSION.SDK_INT >= 30) {
                        systemTop = insets.getInsets(WindowInsets.Type.systemBars()).top;
                        systemBottom = insets.getInsets(WindowInsets.Type.systemBars()).bottom;
                        imeBottom = insets.getInsets(WindowInsets.Type.ime()).bottom;
                    } else {
                        systemTop = insets.getSystemWindowInsetTop();
                        int bottom = insets.getSystemWindowInsetBottom();
                        int navigation = navigationBarHeight();
                        if (bottom > navigation + Ui.dp(this, 40)) {
                            imeBottom = bottom;
                            systemBottom = navigation;
                        } else {
                            imeBottom = 0;
                            systemBottom = bottom;
                        }
                    }
                    boolean wasKeyboardOpen = keyboardOpen;
                    keyboardOpen = imeBottom > 0;
                    applyMainInsets();
                    if (keyboardOpen && !wasKeyboardOpen && focusedField != null) {
                        scrollToField(focusedField);
                    }
                    return insets;
                });
    }

    private int navigationBarHeight() {
        int id = getResources().getIdentifier("navigation_bar_height", "dimen", "android");
        return id > 0 ? getResources().getDimensionPixelSize(id) : Ui.dp(this, 48);
    }

    private void applyMainInsets() {
        if (mainContainer == null) {
            return;
        }
        mainContainer.setPadding(0, systemTop, 0, imeBottom);
        int bottom = keyboardOpen ? Ui.dp(this, 4) : Math.max(systemBottom, Ui.dp(this, 4));
        content.setPadding(Ui.dp(this, 12), 0, Ui.dp(this, 12), bottom);
    }

    // ----- Main screen -----

    private void buildMainView() {
        root = new FrameLayout(this);
        root.setBackgroundColor(Ui.CANVAS);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        mainContainer = new LinearLayout(this);
        mainContainer.setOrientation(LinearLayout.VERTICAL);
        root.addView(
                mainContainer,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        scroll = new ScrollView(this);
        scroll.setFillViewport(false);
        scroll.setVerticalScrollBarEnabled(false);
        scroll.setClipToPadding(false);
        scroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        mainContainer.addView(
                scroll,
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        content.setClipChildren(false);
        content.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        scroll.addView(
                content,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        TextView header = Ui.text(this, APP_NAME, 18, Ui.INK, Ui.bold());
        header.setGravity(Gravity.CENTER);
        header.setTextDirection(View.TEXT_DIRECTION_LTR);
        content.addView(
                header,
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, Ui.dp(this, 44)));

        buildWalletRow();
        buildRecipientField();
        buildAmountField();
        buildPinField();
        buildPreview();
        buildActionRows();
    }

    private void addContent(View view, float topMarginDp) {
        LinearLayout.LayoutParams params =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        params.topMargin = Ui.dp(this, topMarginDp);
        content.addView(view, params);
    }

    private void buildWalletRow() {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        row.setClipChildren(false);

        for (int i = 0; i < Catalogue.WALLETS.size(); i++) {
            Wallet item = Catalogue.WALLETS.get(i);
            if (i > 0) {
                row.addView(Ui.spacer(this, 8));
            }

            FrameLayout card = new FrameLayout(this);
            card.setClipChildren(false);
            card.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            GradientDrawable background = Ui.rounded(this, Ui.CARD, 12, 1, Ui.LINE);
            card.setBackground(background);
            card.setClickable(true);
            card.setFocusable(true);
            card.setContentDescription(item.name);
            card.setOnClickListener(v -> selectWallet(item));

            ImageView logo = new ImageView(this);
            logo.setImageResource(item.logoRes);
            logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
            logo.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
            FrameLayout.LayoutParams logoParams =
                    new FrameLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            Ui.dp(this, 36),
                            Gravity.CENTER);
            logoParams.leftMargin = Ui.dp(this, 16);
            logoParams.rightMargin = Ui.dp(this, 16);
            card.addView(logo, logoParams);

            FrameLayout badge = new FrameLayout(this);
            GradientDrawable badgeBackground = new GradientDrawable();
            badgeBackground.setShape(GradientDrawable.OVAL);
            badgeBackground.setColor(item.color);
            badge.setBackground(badgeBackground);
            badge.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
            ImageView check = new ImageView(this);
            check.setImageResource(R.drawable.ic_check);
            check.setColorFilter(Ui.CARD);
            FrameLayout.LayoutParams checkParams =
                    new FrameLayout.LayoutParams(Ui.dp(this, 12), Ui.dp(this, 12), Gravity.CENTER);
            badge.addView(check, checkParams);
            FrameLayout.LayoutParams badgeParams =
                    new FrameLayout.LayoutParams(
                            Ui.dp(this, 18), Ui.dp(this, 18), Gravity.TOP | Gravity.END);
            badgeParams.topMargin = -Ui.dp(this, 7);
            badgeParams.leftMargin = -Ui.dp(this, 5);
            card.addView(badge, badgeParams);

            row.addView(
                    card,
                    new LinearLayout.LayoutParams(
                            0, ViewGroup.LayoutParams.MATCH_PARENT, 1f));
            walletCards.put(item.id, new WalletCard(card, background, badge));
        }

        LinearLayout.LayoutParams rowParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, Ui.dp(this, 48));
        rowParams.topMargin = Ui.dp(this, 13);
        content.addView(row, rowParams);
    }

    private void buildRecipientField() {
        recipientField =
                createField(
                        Field.RECIPIENT,
                        R.drawable.ic_call,
                        "رقم الجوال",
                        InputType.TYPE_CLASS_NUMBER,
                        false);
        recipientField.input.setImeOptions(EditorInfo.IME_ACTION_NEXT);
        attachDigitsFilter(recipientField.input);
        recipientField.input.addTextChangedListener(
                new SimpleWatcher() {
                    @Override
                    public void afterTextChanged(Editable editable) {
                        if (updatingFields) {
                            return;
                        }
                        String next = editable.toString();
                        boolean justCompleted =
                                Validation.recipientJustCompleted(lastRecipientText, next);
                        lastRecipientText = next;
                        recipientTouched = true;
                        updateMainState();
                        if (justCompleted) {
                            amountField.input.post(
                                    () -> {
                                        if (!sheetOpening) {
                                            amountField.input.requestFocus();
                                        }
                                    });
                        }
                    }
                });
        recipientField.input.setOnEditorActionListener(
                (v, actionId, event) -> {
                    if (actionId == EditorInfo.IME_ACTION_NEXT) {
                        amountField.input.requestFocus();
                        return true;
                    }
                    return false;
                });
        attachFocus(recipientField);

        ImageView contacts =
                createIconButton(
                        R.drawable.ic_person,
                        "جهات الاتصال",
                        v -> pickContact(PickerTarget.MAIN));
        LinearLayout group = wrapFieldWithSibling(recipientField, contacts, 48);
        recipientField.group = group;
        addContent(group, 9);
    }

    private void buildAmountField() {
        amountField =
                createField(
                        Field.AMOUNT,
                        R.drawable.ic_cash,
                        "قيمة الحوالة",
                        InputType.TYPE_CLASS_NUMBER,
                        false);
        amountField.input.setImeOptions(EditorInfo.IME_ACTION_DONE);
        attachDigitsFilter(amountField.input);
        amountField.input.addTextChangedListener(
                new SimpleWatcher() {
                    @Override
                    public void afterTextChanged(Editable editable) {
                        if (updatingFields) {
                            return;
                        }
                        amountTouched = true;
                        updateMainState();
                    }
                });
        amountField.input.setOnEditorActionListener(
                (v, actionId, event) -> {
                    if (actionId == EditorInfo.IME_ACTION_DONE) {
                        v.clearFocus();
                        hideKeyboard(v);
                        return true;
                    }
                    return false;
                });
        attachFocus(amountField);

        buildToggle();
        LinearLayout group = wrapFieldWithSibling(amountField, toggle, 124);
        amountField.group = group;
        addContent(group, 9);
    }

    private void buildToggle() {
        toggle = new LinearLayout(this);
        toggle.setOrientation(LinearLayout.HORIZONTAL);
        toggle.setGravity(Gravity.CENTER_VERTICAL);
        toggle.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        toggle.setBackground(Ui.rounded(this, Ui.CARD, 10, 1, Ui.LINE));
        toggle.setPadding(Ui.dp(this, 2), Ui.dp(this, 2), Ui.dp(this, 2), Ui.dp(this, 2));

        segmentFriend = createSegment("صديق", Catalogue.FRIEND);
        segmentMerchant = createSegment("تاجر", Catalogue.MERCHANT);
        segmentFriendBackground = Ui.rounded(this, Color.TRANSPARENT, 8, 0, 0);
        segmentMerchantBackground = Ui.rounded(this, Color.TRANSPARENT, 8, 0, 0);
        segmentFriend.setBackground(segmentFriendBackground);
        segmentMerchant.setBackground(segmentMerchantBackground);
        toggle.addView(
                segmentFriend,
                new LinearLayout.LayoutParams(
                        0, ViewGroup.LayoutParams.MATCH_PARENT, 1f));
        toggle.addView(
                segmentMerchant,
                new LinearLayout.LayoutParams(
                        0, ViewGroup.LayoutParams.MATCH_PARENT, 1f));
    }

    private Button createSegment(String label, String type) {
        Button segment = Ui.button(this, label, 14, Ui.INK, Ui.regular());
        segment.setContentDescription(label);
        segment.setOnClickListener(
                v -> {
                    recipientType = type;
                    updateMainState();
                });
        return segment;
    }

    private void buildPinField() {
        pinField =
                createField(
                        Field.PIN,
                        R.drawable.ic_lock,
                        "كلمة السر",
                        InputType.TYPE_CLASS_NUMBER,
                        true);
        pinField.input.setImeOptions(EditorInfo.IME_ACTION_DONE);
        pinField.input.setTransformationMethod(PasswordTransformationMethod.getInstance());
        if (Build.VERSION.SDK_INT >= 26) {
            pinField.input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        }
        attachDigitsFilter(pinField.input);
        pinField.input.addTextChangedListener(
                new SimpleWatcher() {
                    @Override
                    public void afterTextChanged(Editable editable) {
                        if (updatingFields) {
                            return;
                        }
                        pinTouched = true;
                        updateMainState();
                    }
                });
        pinField.input.setOnEditorActionListener(
                (v, actionId, event) -> {
                    if (actionId == EditorInfo.IME_ACTION_DONE) {
                        v.clearFocus();
                        hideKeyboard(v);
                        return true;
                    }
                    return false;
                });
        pinField.input.setLayoutParams(
                new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f));

        pinField.trailing = new ImageView(this);
        pinField.trailing.setImageResource(R.drawable.ic_eye);
        pinField.trailing.setColorFilter(Ui.MUTED);
        pinField.trailing.setScaleType(ImageView.ScaleType.FIT_CENTER);
        pinField.trailing.setPadding(
                Ui.dp(this, 13), Ui.dp(this, 13), Ui.dp(this, 13), Ui.dp(this, 13));
        pinField.trailing.setBackgroundResource(Ui.selectableBorderlessBackground(this));
        pinField.trailing.setClickable(true);
        pinField.trailing.setFocusable(true);
        pinField.trailing.setOnClickListener(
                v -> {
                    pinVisible = !pinVisible;
                    updateMainState();
                });
        pinField.box.addView(
                pinField.trailing,
                new LinearLayout.LayoutParams(Ui.dp(this, 48), ViewGroup.LayoutParams.MATCH_PARENT));
        attachFocus(pinField);

        LinearLayout group = new LinearLayout(this);
        group.setOrientation(LinearLayout.VERTICAL);
        group.addView(
                pinField.box,
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, Ui.dp(this, 48)));
        LinearLayout.LayoutParams errorParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        errorParams.topMargin = Ui.dp(this, 2);
        group.addView(pinField.error, errorParams);
        pinField.group = group;
        addContent(group, 9);
    }

    private void buildPreview() {
        preview = Ui.text(this, "", 14, Ui.INK, Ui.regular());
        preview.setGravity(Gravity.CENTER);
        preview.setSingleLine(true);
        preview.setTextIsSelectable(true);
        preview.setEllipsize(android.text.TextUtils.TruncateAt.END);
        preview.setBackground(Ui.rounded(this, Ui.CARD, 8, 1, Ui.LINE));
        preview.setPadding(Ui.dp(this, 8), 0, Ui.dp(this, 8), 0);
        preview.setFontFeatureSettings("tnum");
        preview.setContentDescription("الرمز");
        addContent(preview, 9);
        LinearLayout.LayoutParams previewParams =
                (LinearLayout.LayoutParams) preview.getLayoutParams();
        previewParams.height = Ui.dp(this, 32);
    }

    private void buildActionRows() {
        LinearLayout sendRow = new LinearLayout(this);
        sendRow.setOrientation(LinearLayout.HORIZONTAL);
        sendRow.setGravity(Gravity.CENTER_VERTICAL);
        sendRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        sendButton = Ui.button(this, "إرسال", 17, Ui.CARD, Ui.bold());
        sendBackground = Ui.rounded(this, wallet.color, 10, 0, 0);
        sendButton.setBackground(sendBackground);
        sendButton.setOnClickListener(v -> sendTransfer());
        sendRow.addView(
                sendButton,
                new LinearLayout.LayoutParams(0, Ui.dp(this, 48), 1f));

        sendBalanceSpacer = Ui.spacer(this, 8);
        sendRow.addView(sendBalanceSpacer);

        balanceButton = Ui.button(this, "فحص الرصيد", 16, Ui.INK, Ui.medium());
        balanceButton.setBackground(Ui.rounded(this, Ui.CARD, 10, 1, Ui.LINE));
        balanceButton.setOnClickListener(v -> checkBalance());
        sendRow.addView(
                balanceButton,
                new LinearLayout.LayoutParams(0, Ui.dp(this, 48), 1f));
        addContent(sendRow, 9);

        LinearLayout listsRow = new LinearLayout(this);
        listsRow.setOrientation(LinearLayout.HORIZONTAL);
        listsRow.setGravity(Gravity.CENTER_VERTICAL);
        listsRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        Button favouritesButton = Ui.button(this, "المفضلة", 15, Ui.INK, Ui.medium());
        favouritesButton.setBackground(Ui.rounded(this, Ui.CARD, 10, 1, Ui.LINE));
        favouritesButton.setContentDescription("المفضلة");
        favouritesButton.setOnClickListener(v -> showSheet(SheetMode.FAVOURITES));
        listsRow.addView(
                favouritesButton,
                new LinearLayout.LayoutParams(0, Ui.dp(this, 48), 1f));
        listsRow.addView(Ui.spacer(this, 8));

        Button recentButton = Ui.button(this, "الأخيرة", 15, Ui.INK, Ui.medium());
        recentButton.setBackground(Ui.rounded(this, Ui.CARD, 10, 1, Ui.LINE));
        recentButton.setContentDescription("الأخيرة");
        recentButton.setOnClickListener(v -> showSheet(SheetMode.RECENT));
        listsRow.addView(
                recentButton,
                new LinearLayout.LayoutParams(0, Ui.dp(this, 48), 1f));
        addContent(listsRow, 9);
    }

    private FieldBox createField(
            Field field, int iconRes, String hint, int inputType, boolean secure) {
        FieldBox box = new FieldBox();
        box.field = field;
        box.box = new LinearLayout(this);
        box.box.setOrientation(LinearLayout.HORIZONTAL);
        box.box.setGravity(Gravity.CENTER_VERTICAL);
        box.box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        box.background = Ui.rounded(this, Ui.CARD, 10, 1, Ui.LINE);
        box.box.setBackground(box.background);
        if (secure) {
            // The eye button owns the left edge, so the row needs no left padding.
            box.box.setPadding(0, 0, Ui.dp(this, 12), 0);
        } else {
            box.box.setPadding(Ui.dp(this, 12), 0, Ui.dp(this, 12), 0);
        }

        ImageView icon = Ui.icon(this, iconRes, 20, Ui.MUTED);
        LinearLayout.LayoutParams iconParams = (LinearLayout.LayoutParams) icon.getLayoutParams();
        iconParams.setMarginEnd(Ui.dp(this, 8));
        box.box.addView(icon, iconParams);

        EditText input = new EditText(this);
        input.setBackground(null);
        input.setPadding(0, 0, 0, 0);
        input.setTextSize(16);
        input.setTextColor(Ui.INK);
        input.setHintTextColor(Ui.PLACEHOLDER);
        input.setHint(hint);
        input.setSingleLine(true);
        input.setInputType(inputType);
        input.setTextDirection(View.TEXT_DIRECTION_LTR);
        input.setGravity(Gravity.RIGHT | Gravity.CENTER_VERTICAL);
        input.setIncludeFontPadding(false);
        input.setSaveEnabled(false);
        input.setImeOptions(EditorInfo.IME_ACTION_DONE);
        box.input = input;
        if (!secure) {
            box.box.addView(
                    input,
                    new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f));
        } else {
            box.box.addView(
                    input,
                    new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f));
            // The trailing eye button is added by the PIN field builder.
        }

        box.error = Ui.text(this, "", 12, Ui.ERROR, Ui.regular());
        box.error.setGravity(Gravity.RIGHT);
        box.error.setVisibility(View.GONE);
        return box;
    }

    private LinearLayout wrapFieldWithSibling(FieldBox field, View sibling, int siblingWidthDp) {
        LinearLayout group = new LinearLayout(this);
        group.setOrientation(LinearLayout.VERTICAL);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        row.addView(
                field.box,
                new LinearLayout.LayoutParams(0, Ui.dp(this, 48), 1f));
        row.addView(Ui.spacer(this, 8));
        row.addView(
                sibling,
                new LinearLayout.LayoutParams(
                        Ui.dp(this, siblingWidthDp), Ui.dp(this, 48)));
        group.addView(
                row,
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        LinearLayout.LayoutParams errorParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        errorParams.topMargin = Ui.dp(this, 2);
        group.addView(field.error, errorParams);
        return group;
    }

    private ImageView createIconButton(int iconRes, String description, View.OnClickListener onClick) {
        ImageView button = new ImageView(this);
        button.setImageResource(iconRes);
        button.setColorFilter(Ui.MUTED);
        button.setScaleType(ImageView.ScaleType.FIT_CENTER);
        button.setPadding(Ui.dp(this, 14), Ui.dp(this, 14), Ui.dp(this, 14), Ui.dp(this, 14));
        button.setBackground(Ui.rounded(this, Ui.CARD, 10, 1, Ui.LINE));
        button.setContentDescription(description);
        button.setClickable(true);
        button.setFocusable(true);
        button.setOnClickListener(onClick);
        return button;
    }

    private void attachFocus(FieldBox field) {
        field.input.setOnFocusChangeListener(
                (v, hasFocus) -> {
                    if (hasFocus) {
                        focusedField = field.field;
                        updateMainState();
                        scrollToField(field.field);
                    } else {
                        if (focusedField == field.field) {
                            focusedField = null;
                        }
                        if (!sheetOpening
                                && !(field.field == Field.PIN
                                        && (suppressPinBlur || ignorePinBlurAfterSend))) {
                            markTouched(field.field);
                        }
                        updateMainState();
                    }
                });
    }

    private void markTouched(Field field) {
        if (field == Field.RECIPIENT) {
            recipientTouched = true;
        } else if (field == Field.AMOUNT) {
            amountTouched = true;
        } else {
            pinTouched = true;
        }
    }

    private static void attachDigitsFilter(EditText input) {
        InputFilter filter =
                (source, start, end, dest, dstart, dend) -> {
                    CharSequence raw = source.subSequence(start, end);
                    String digits = Validation.digitsOnly(raw.toString());
                    if (digits.length() == raw.length() && raw.toString().equals(digits)) {
                        return null;
                    }
                    return digits;
                };
        input.setFilters(new InputFilter[] {filter});
    }

    private void scrollToField(Field field) {
        View target = null;
        if (field == Field.RECIPIENT && recipientField != null) {
            target = recipientField.group;
        } else if (field == Field.AMOUNT && amountField != null) {
            target = amountField.group;
        } else if (field == Field.PIN && pinField != null) {
            target = pinField.group;
        }
        if (target == null) {
            return;
        }
        View view = target;
        scroll.post(
                () -> scroll.smoothScrollTo(0, Math.max(0, view.getTop() - Ui.dp(this, 4))));
    }

    private void setTextProgrammatically(EditText edit, String value) {
        boolean previous = updatingFields;
        updatingFields = true;
        edit.setText(value);
        edit.setSelection(edit.getText().length());
        updatingFields = previous;
    }

    private void clearPin() {
        suppressPinBlur = true;
        if (pinField != null && pinField.input.hasFocus()) {
            pinField.input.clearFocus();
        }
        suppressPinBlur = false;
        if (pinField != null) {
            setTextProgrammatically(pinField.input, "");
        }
        pinVisible = false;
        pinTouched = false;
    }

    private void selectWallet(Wallet next) {
        if (wallet.id.equals(next.id)) {
            return;
        }
        wallet = next;
        clearPin();
        updateMainState();
    }

    private void togglePinVisibility() {
        pinVisible = !pinVisible;
        updateMainState();
    }

    private void updateMainState() {
        if (recipientField == null || amountField == null || pinField == null) {
            return;
        }
        String recipient = recipientField.input.getText().toString();
        String amount = amountField.input.getText().toString();
        String pin = pinField.input.getText().toString();
        Validation.TransferValidation validation =
                Validation.validateTransfer(wallet, recipient, amount, pin);

        String recipientError = recipientTouched ? validation.recipient : null;
        String amountError = amountTouched ? validation.amount : null;
        String pinError = wallet.needsPin && pinTouched ? validation.pin : null;

        applyMainError(recipientField, recipientError);
        applyMainError(amountField, amountError);
        applyMainError(pinField, pinError);
        pinField.group.setVisibility(wallet.needsPin ? View.VISIBLE : View.GONE);

        for (Wallet item : Catalogue.WALLETS) {
            WalletCard card = walletCards.get(item.id);
            if (card == null) {
                continue;
            }
            boolean selected = item.id.equals(wallet.id);
            Ui.updateRounded(
                    this,
                    card.background,
                    Ui.CARD,
                    12,
                    selected ? 2 : 1,
                    selected ? item.color : Ui.LINE);
            card.badge.setVisibility(selected ? View.VISIBLE : View.GONE);
            card.view.setSelected(selected);
        }

        toggle.setVisibility(wallet.hasRecipientType ? View.VISIBLE : View.GONE);
        updateSegment(segmentFriend, segmentFriendBackground, Catalogue.FRIEND.equals(recipientType));
        updateSegment(
                segmentMerchant, segmentMerchantBackground, Catalogue.MERCHANT.equals(recipientType));

        String previewPin = wallet.needsPin ? "****" : null;
        String code =
                Catalogue.buildUssdCode(
                        wallet,
                        recipient,
                        amount,
                        previewPin,
                        wallet.hasRecipientType ? recipientType : null);
        preview.setText("\u2066" + code + "\u2069");

        if (pinField.trailing != null) {
            pinField.trailing.setImageResource(
                    pinVisible ? R.drawable.ic_eye_off : R.drawable.ic_eye);
            pinField.trailing.setContentDescription(
                    pinVisible ? "إخفاء كلمة السر" : "إظهار كلمة السر");
            boolean currentlyVisible = pinField.input.getTransformationMethod() == null;
            if (currentlyVisible != pinVisible) {
                pinField.input.setTransformationMethod(
                        pinVisible ? null : PasswordTransformationMethod.getInstance());
            }
        }

        sendButton.setEnabled(validation.valid);
        sendButton.setAlpha(validation.valid ? 1f : 0.4f);
        Ui.updateRounded(this, sendBackground, wallet.color, 10, 0, 0);

        String balanceCode = Catalogue.buildBalanceCode(wallet);
        boolean hasBalance = balanceCode != null;
        balanceButton.setVisibility(hasBalance ? View.VISIBLE : View.GONE);
        sendBalanceSpacer.setVisibility(hasBalance ? View.VISIBLE : View.GONE);
    }

    private void applyMainError(FieldBox field, String message) {
        int visibility = message == null ? View.GONE : View.VISIBLE;
        if (field.error.getVisibility() != visibility) {
            field.error.setVisibility(visibility);
        }
        if (message != null && !message.contentEquals(field.error.getText())) {
            field.error.setText(message);
        }
        int borderColor =
                message != null
                        ? Ui.ERROR
                        : (focusedField == field.field ? wallet.color : Ui.LINE);
        Ui.updateRounded(this, field.background, Ui.CARD, 10, 1, borderColor);
    }

    private void updateSegment(Button segment, GradientDrawable background, boolean selected) {
        Ui.updateRounded(
                this,
                background,
                selected ? wallet.color : Color.TRANSPARENT,
                8,
                0,
                0);
        segment.setTextColor(selected ? Ui.CARD : Ui.INK);
        segment.setTypeface(selected ? Ui.bold() : Ui.regular());
        segment.setSelected(selected);
    }

    private void sendTransfer() {
        String recipient = recipientField.input.getText().toString();
        String amount = amountField.input.getText().toString();
        String pin = pinField.input.getText().toString();
        Validation.TransferValidation validation =
                Validation.validateTransfer(wallet, recipient, amount, pin);
        if (!validation.valid) {
            return;
        }
        String code =
                Catalogue.buildUssdCode(
                        wallet,
                        recipient,
                        amount,
                        wallet.needsPin ? pin : null,
                        wallet.hasRecipientType ? recipientType : null);
        if (openDialer(code)) {
            RecentTransfer transfer =
                    new RecentTransfer(
                            wallet.id,
                            recipient,
                            amount,
                            wallet.hasRecipientType ? recipientType : null);
            recents = Recents.addRecent(recents, transfer);
            store.saveRecent(recents);
            ignorePinBlurAfterSend = true;
            clearPin();
            updateMainState();
        }
    }

    private void checkBalance() {
        String code = Catalogue.buildBalanceCode(wallet);
        if (code != null) {
            openDialer(code);
        }
    }

    private boolean openDialer(String code) {
        try {
            startActivity(new Intent(Intent.ACTION_DIAL, Uri.parse(Dial.ussdTelUrl(code))));
            return true;
        } catch (RuntimeException exception) {
            Ui.errorDialog(
                    this,
                    "تعذر فتح الاتصال",
                    "لم نتمكن من فتح لوحة الاتصال. حاول مرة أخرى.");
            return false;
        }
    }

    private void hideKeyboard(View view) {
        InputMethodManager imm = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        if (imm != null && view != null) {
            imm.hideSoftInputFromWindow(view.getWindowToken(), 0);
        }
    }

    private void hideMainKeyboard() {
        View focused = getCurrentFocus();
        if (focused != null) {
            hideKeyboard(focused);
            focused.clearFocus();
        }
    }

    // ----- Contact picker -----

    private void pickContact(PickerTarget target) {
        pickerTarget = target;
        Intent intent =
                new Intent(
                        Intent.ACTION_PICK,
                        ContactsContract.CommonDataKinds.Phone.CONTENT_URI);
        try {
            startActivityForResult(intent, REQ_PICK_CONTACT);
        } catch (ActivityNotFoundException exception) {
            showPickerError();
        } catch (RuntimeException exception) {
            showPickerError();
        }
    }

    private void showPickerError() {
        Ui.errorDialog(
                this,
                "تعذر فتح جهات الاتصال",
                "لم نتمكن من الوصول إلى جهات الاتصال. حاول مرة أخرى.");
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_PICK_CONTACT) {
            return;
        }
        PickerTarget target = pickerTarget;
        pickerTarget = null;
        if (resultCode != RESULT_OK || data == null || data.getData() == null) {
            return;
        }
        String raw;
        try {
            raw = queryPickedNumber(data.getData());
        } catch (RuntimeException exception) {
            showPickerError();
            return;
        }
        if (raw == null) {
            return;
        }
        String number = Phone.normalisePhone(raw);
        if (target == PickerTarget.FORM) {
            applyPickedToForm(number);
        } else {
            applyPickedToMain(number);
        }
    }

    private String queryPickedNumber(Uri uri) {
        String[] projection = {ContactsContract.CommonDataKinds.Phone.NUMBER};
        try (Cursor cursor = getContentResolver().query(uri, projection, null, null, null)) {
            if (cursor == null || !cursor.moveToFirst()) {
                return null;
            }
            int index = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER);
            if (index < 0) {
                return null;
            }
            return cursor.getString(index);
        }
    }

    private void applyPickedToMain(String number) {
        setTextProgrammatically(recipientField.input, number);
        lastRecipientText = number;
        recipientTouched = true;
        updateMainState();
        if (Validation.recipientJustCompleted("", number)) {
            focusAmountAfterPick = true;
            if (root.hasWindowFocus()) {
                focusAmountAfterPickNow();
            }
        }
    }

    private void applyPickedToForm(String number) {
        if (formRecipientField == null
                || sheetDialog == null
                || !sheetDialog.isShowing()) {
            return;
        }
        setTextProgrammatically(formRecipientField.input, number);
        if (formSubmitted) {
            updateFormErrors();
        }
        if (formNameField != null
                && formNameField.input.getText().toString().trim().isEmpty()) {
            focusFormNameAfterFocus = true;
            if (sheetRoot != null && sheetRoot.hasWindowFocus()) {
                focusFormNameAfterFocus = false;
                formNameField.input.clearFocus();
                focusFormName();
            }
        }
    }

    // ----- Bottom sheets -----

    private void showSheet(SheetMode mode) {
        if (sheetDialog != null) {
            return;
        }
        sheetOpening = true;
        hideMainKeyboard();
        openSheet = mode;
        draft = null;
        formSubmitted = false;
        focusFormNamePending = false;
        formNameField = null;
        formRecipientField = null;
        createSheetDialog();
    }

    private void createSheetDialog() {
        sheetDialog =
                new Dialog(this, R.style.Theme_UssdCode_Sheet) {
                    @Override
                    @SuppressLint("GestureBackNavigation")
                    public void onBackPressed() {
                        handleSheetBack();
                    }
                };
        sheetDialog.requestWindowFeature(Window.FEATURE_NO_TITLE);
        sheetDialog.setCanceledOnTouchOutside(false);

        sheetRoot = new FrameLayout(this);
        sheetRoot.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        sheetRoot.setBackgroundColor(Color.TRANSPARENT);

        View backdrop = new View(this);
        backdrop.setBackgroundColor(COLOR_BACKDROP);
        backdrop.setContentDescription("إغلاق");
        backdrop.setOnClickListener(v -> closeSheet());
        sheetRoot.addView(
                backdrop,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        sheetContainer = new LinearLayout(this);
        sheetContainer.setOrientation(LinearLayout.VERTICAL);
        sheetContainer.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        sheetContainer.setBackground(Ui.topRounded(this, Ui.CARD, 16));
        sheetContainer.setPadding(
                Ui.dp(this, 12), Ui.dp(this, 8), Ui.dp(this, 12), Ui.dp(this, 12));
        sheetRoot.addView(
                sheetContainer,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.WRAP_CONTENT,
                        Gravity.BOTTOM));

        sheetHeader = new LinearLayout(this);
        sheetHeader.setOrientation(LinearLayout.HORIZONTAL);
        sheetHeader.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        sheetHeader.setGravity(Gravity.CENTER_VERTICAL);
        sheetContainer.addView(
                sheetHeader,
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, Ui.dp(this, 48)));

        sheetScroll = new MaxHeightScrollView(this);
        sheetScroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        sheetContent = new LinearLayout(this);
        sheetContent.setOrientation(LinearLayout.VERTICAL);
        sheetContent.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        sheetScroll.addView(
                sheetContent,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        sheetContainer.addView(
                sheetScroll,
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        sheetDialog.setContentView(sheetRoot);

        sheetRoot
                .getViewTreeObserver()
                .addOnWindowFocusChangeListener(
                        hasFocus -> {
                            if (hasFocus
                                    && focusFormNameAfterFocus
                                    && draft != null
                                    && formNameField != null) {
                                focusFormNameAfterFocus = false;
                                formNameField.input.clearFocus();
                                focusFormName();
                            }
                        });

        sheetRoot.setOnApplyWindowInsetsListener(
                (view, insets) -> {
                    if (Build.VERSION.SDK_INT >= 30) {
                        sheetNavBottom =
                                insets.getInsets(WindowInsets.Type.systemBars()).bottom;
                        sheetImeBottom = insets.getInsets(WindowInsets.Type.ime()).bottom;
                    } else {
                        int bottom = insets.getSystemWindowInsetBottom();
                        int navigation = navigationBarHeight();
                        if (bottom > navigation + Ui.dp(this, 40)) {
                            sheetImeBottom = bottom;
                            sheetNavBottom = navigation;
                        } else {
                            sheetImeBottom = 0;
                            sheetNavBottom = bottom;
                        }
                    }
                    applySheetInsets();
                    return insets;
                });

        sheetDialog.setOnDismissListener(
                d -> {
                    if (sheetDialog != d) {
                        return;
                    }
                    sheetDialog = null;
                    sheetRoot = null;
                    sheetContainer = null;
                    sheetHeader = null;
                    sheetScroll = null;
                    sheetContent = null;
                    openSheet = null;
                    draft = null;
                    formSubmitted = false;
                    if (Build.VERSION.SDK_INT >= 33 && sheetBackCallback != null) {
                        ((Dialog) d)
                                .getOnBackInvokedDispatcher()
                                .unregisterOnBackInvokedCallback(sheetBackCallback);
                        sheetBackCallback = null;
                    }
                    focusFormNamePending = false;
                    focusFormNameAfterFocus = false;
                    formNameField = null;
                    formRecipientField = null;
                    sheetOpening = false;
                    sheetNavBottom = 0;
                    sheetImeBottom = 0;
                });

        renderSheet();
        configureSheetWindow(sheetDialog);
        sheetDialog.show();
        if (Build.VERSION.SDK_INT >= 33) {
            sheetBackCallback = this::handleSheetBack;
            sheetDialog
                    .getOnBackInvokedDispatcher()
                    .registerOnBackInvokedCallback(
                            OnBackInvokedDispatcher.PRIORITY_DEFAULT, sheetBackCallback);
        }
        Window window = sheetDialog.getWindow();
        if (window != null) {
            window.setLayout(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        }
        sheetContainer.startAnimation(AnimationUtils.loadAnimation(this, R.anim.sheet_in));
        sheetRoot.requestApplyInsets();
        applySheetInsets();
        if (focusFormNamePending) {
            focusFormNamePending = false;
            focusFormName();
        }
    }

    private void configureSheetWindow(Dialog dialog) {
        Window window = dialog.getWindow();
        if (window == null) {
            return;
        }
        window.setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
        window.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
        } else {
            int flags =
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
            window.getDecorView().setSystemUiVisibility(flags);
        }
        if (Build.VERSION.SDK_INT >= 29) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        window.getDecorView().setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        applyLightSystemBars(window.getDecorView());
        WindowManager.LayoutParams attributes = window.getAttributes();
        attributes.width = ViewGroup.LayoutParams.MATCH_PARENT;
        attributes.height = ViewGroup.LayoutParams.MATCH_PARENT;
        attributes.gravity = Gravity.TOP | Gravity.START;
        window.setAttributes(attributes);
    }

    private void applySheetInsets() {
        if (sheetRoot == null || sheetContainer == null || sheetScroll == null) {
            return;
        }
        sheetRoot.setPadding(0, 0, 0, sheetImeBottom);
        int bottomPadding =
                sheetImeBottom > 0
                        ? Ui.dp(this, 12)
                        : Math.max(sheetNavBottom, Ui.dp(this, 12));
        sheetContainer.setPadding(
                Ui.dp(this, 12), Ui.dp(this, 8), Ui.dp(this, 12), bottomPadding);

        int fullHeight = getResources().getDisplayMetrics().heightPixels;
        int available = Math.max(0, fullHeight - sheetImeBottom);
        int maxTotal = Math.min(Math.round(fullHeight * 0.75f), available);
        int fixed = Ui.dp(this, 48) + Ui.dp(this, 8) + bottomPadding;
        sheetScroll.setMaxHeight(Math.max(0, maxTotal - fixed));
    }

    private void handleSheetBack() {
        if (draft != null) {
            showSheetList();
        } else {
            closeSheet();
        }
    }

    private void closeSheet() {
        sheetOpening = false;
        if (sheetDialog != null) {
            sheetDialog.dismiss();
        } else {
            openSheet = null;
            draft = null;
        }
    }

    private void renderSheet() {
        if (sheetHeader == null || sheetContent == null) {
            return;
        }
        sheetHeader.removeAllViews();
        sheetContent.removeAllViews();
        if (draft != null) {
            renderFavouriteForm();
        } else if (openSheet == SheetMode.RECENT) {
            renderRecentList();
        } else {
            renderFavouritesList();
        }
        sheetScroll.scrollTo(0, 0);
        applySheetInsets();
    }

    private TextView addSheetHeader(String title, String actionLabel, int actionColor, Runnable action) {
        TextView titleView = Ui.text(this, title, 17, Ui.INK, Ui.bold());
        titleView.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
        sheetHeader.addView(
                titleView,
                new LinearLayout.LayoutParams(
                        0, ViewGroup.LayoutParams.MATCH_PARENT, 1f));
        if (actionLabel != null) {
            Button actionButton =
                    Ui.button(this, actionLabel, 14, actionColor, Ui.medium());
            actionButton.setPadding(Ui.dp(this, 8), 0, Ui.dp(this, 8), 0);
            actionButton.setBackgroundResource(Ui.selectableBorderlessBackground(this));
            actionButton.setOnClickListener(v -> action.run());
            sheetHeader.addView(
                    actionButton,
                    new LinearLayout.LayoutParams(
                            ViewGroup.LayoutParams.WRAP_CONTENT,
                            ViewGroup.LayoutParams.MATCH_PARENT));
        }
        return titleView;
    }

    private TextView emptyText(String message) {
        TextView view = Ui.text(this, message, 15, Ui.MUTED, Ui.regular());
        view.setGravity(Gravity.CENTER);
        view.setPadding(Ui.dp(this, 0), Ui.dp(this, 32), Ui.dp(this, 0), Ui.dp(this, 32));
        return view;
    }

    private View divider() {
        View line = new View(this);
        line.setBackgroundColor(Ui.LINE);
        return line;
    }

    private void addDivider() {
        sheetContent.addView(
                divider(),
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, Ui.dp(this, 1)));
    }

    private void renderRecentList() {
        boolean hasEntries = !recents.isEmpty();
        addSheetHeader(
                "الأخيرة",
                hasEntries ? "مسح الكل" : null,
                Ui.ERROR,
                () -> confirmClearRecent());
        if (!hasEntries) {
            sheetContent.addView(
                    emptyText("لا توجد حوالات أخيرة بعد"),
                    new LinearLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.WRAP_CONTENT));
            return;
        }
        for (RecentTransfer entry : recents) {
            addDivider();
            sheetContent.addView(
                    createRecentRow(entry),
                    new LinearLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.WRAP_CONTENT));
        }
    }

    private View createRecentRow(RecentTransfer entry) {
        Wallet entryWallet = Catalogue.byId(entry.walletId);
        String type = recipientTypeLabel(entry.recipientType);
        String description =
                joinAccessibility(
                        new String[] {
                            entry.recipient,
                            entry.amount,
                            entryWallet == null ? null : entryWallet.name,
                            type
                        });

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        row.setMinimumHeight(Ui.dp(this, 56));

        LinearLayout main = new LinearLayout(this);
        main.setOrientation(LinearLayout.HORIZONTAL);
        main.setGravity(Gravity.CENTER_VERTICAL);
        main.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        main.setMinimumHeight(Ui.dp(this, 56));
        main.setClickable(true);
        main.setFocusable(true);
        main.setContentDescription(description);
        main.setOnClickListener(v -> refill(entry));

        if (entryWallet != null) {
            ImageView logo = new ImageView(this);
            logo.setImageResource(entryWallet.logoRes);
            logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
            logo.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
            LinearLayout.LayoutParams logoParams =
                    new LinearLayout.LayoutParams(Ui.dp(this, 64), Ui.dp(this, 28));
            logoParams.setMarginEnd(Ui.dp(this, 10));
            main.addView(logo, logoParams);
        }

        LinearLayout details = new LinearLayout(this);
        details.setOrientation(LinearLayout.VERTICAL);
        details.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
        details.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        TextView recipient = Ui.text(this, entry.recipient, 16, Ui.INK, Ui.medium());
        recipient.setTextDirection(View.TEXT_DIRECTION_LTR);
        recipient.setFontFeatureSettings("tnum");
        details.addView(
                recipient,
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.WRAP_CONTENT,
                        ViewGroup.LayoutParams.WRAP_CONTENT));

        String summary = "المبلغ: " + entry.amount + (type == null ? "" : " · " + type);
        TextView summaryView = Ui.text(this, summary, 13, Ui.MUTED, Ui.regular());
        details.addView(
                summaryView,
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.WRAP_CONTENT,
                        ViewGroup.LayoutParams.WRAP_CONTENT));
        main.addView(
                details,
                new LinearLayout.LayoutParams(
                        0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        row.addView(
                main,
                new LinearLayout.LayoutParams(
                        0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        boolean saved = Favourites.findFavourite(favourites, entry.recipient) != null;
        ImageView star = new ImageView(this);
        star.setImageResource(saved ? R.drawable.ic_star : R.drawable.ic_star_border);
        star.setColorFilter(Ui.MUTED);
        star.setScaleType(ImageView.ScaleType.FIT_CENTER);
        star.setPadding(Ui.dp(this, 12), Ui.dp(this, 14), Ui.dp(this, 12), Ui.dp(this, 14));
        star.setBackgroundResource(Ui.selectableBorderlessBackground(this));
        star.setContentDescription(saved ? "محفوظ في المفضلة" : "إضافة إلى المفضلة");
        star.setClickable(true);
        star.setFocusable(true);
        star.setOnClickListener(v -> favouriteFromRecent(entry));
        row.addView(
                star,
                new LinearLayout.LayoutParams(Ui.dp(this, 44), Ui.dp(this, 48)));

        ImageView delete = new ImageView(this);
        delete.setImageResource(R.drawable.ic_delete);
        delete.setColorFilter(Ui.MUTED);
        delete.setScaleType(ImageView.ScaleType.FIT_CENTER);
        delete.setPadding(Ui.dp(this, 12), Ui.dp(this, 14), Ui.dp(this, 12), Ui.dp(this, 14));
        delete.setBackgroundResource(Ui.selectableBorderlessBackground(this));
        delete.setContentDescription("حذف " + entry.recipient);
        delete.setClickable(true);
        delete.setFocusable(true);
        delete.setOnClickListener(
                v -> {
                    recents = Recents.removeRecent(recents, entry);
                    store.saveRecent(recents);
                    renderSheet();
                });
        row.addView(
                delete,
                new LinearLayout.LayoutParams(Ui.dp(this, 44), Ui.dp(this, 48)));

        return row;
    }

    private static String joinAccessibility(String[] parts) {
        StringBuilder builder = new StringBuilder();
        for (String part : parts) {
            if (part == null || part.isEmpty()) {
                continue;
            }
            if (builder.length() > 0) {
                builder.append("، ");
            }
            builder.append(part);
        }
        return builder.toString();
    }

    private static String recipientTypeLabel(String type) {
        if (Catalogue.FRIEND.equals(type)) {
            return "صديق";
        }
        if (Catalogue.MERCHANT.equals(type)) {
            return "تاجر";
        }
        return null;
    }

    private void renderFavouritesList() {
        addSheetHeader(
                "المفضلة",
                "إضافة",
                Ui.INK,
                () -> openDraft(new FavouriteDraft("", "", null), true));
        if (favourites.isEmpty()) {
            sheetContent.addView(
                    emptyText("لا توجد مفضلة بعد. اضغط «إضافة»، أو ☆ بجانب حوالة في «الأخيرة»."),
                    new LinearLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.WRAP_CONTENT));
            return;
        }
        for (Favourite favourite : favourites) {
            addDivider();
            LinearLayout entry = new LinearLayout(this);
            entry.setOrientation(LinearLayout.VERTICAL);
            entry.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
            entry.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            entry.setMinimumHeight(Ui.dp(this, 56));
            entry.setPadding(0, Ui.dp(this, 6), 0, Ui.dp(this, 6));
            entry.setClickable(true);
            entry.setLongClickable(true);
            entry.setFocusable(true);
            entry.setContentDescription(favourite.name + "، " + favourite.recipient);
            entry.setOnClickListener(v -> fillRecipient(favourite));
            entry.setOnLongClickListener(
                    v -> {
                        showFavouriteActions(favourite);
                        return true;
                    });

            TextView name = Ui.text(this, favourite.name, 16, Ui.INK, Ui.medium());
            name.setGravity(Gravity.RIGHT);
            name.setSingleLine(true);
            name.setEllipsize(android.text.TextUtils.TruncateAt.END);
            entry.addView(
                    name,
                    new LinearLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.WRAP_CONTENT));

            TextView recipient = Ui.text(this, favourite.recipient, 13, Ui.MUTED, Ui.regular());
            recipient.setGravity(Gravity.RIGHT);
            recipient.setTextDirection(View.TEXT_DIRECTION_LTR);
            recipient.setFontFeatureSettings("tnum");
            entry.addView(
                    recipient,
                    new LinearLayout.LayoutParams(
                            ViewGroup.LayoutParams.WRAP_CONTENT,
                            ViewGroup.LayoutParams.WRAP_CONTENT));

            sheetContent.addView(
                    entry,
                    new LinearLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.WRAP_CONTENT));
        }
    }

    private void renderFavouriteForm() {
        addSheetHeader(draft.editing == null ? "إضافة مفضلة" : "تعديل المفضلة", null, Ui.INK, null);

        formNameField = createFormField(false, "الاسم", 40);
        formNameField.input.setText(draft.name);
        formNameField.input.setImeOptions(EditorInfo.IME_ACTION_DONE);
        formNameField.input.setOnEditorActionListener(
                (v, actionId, event) -> {
                    boolean enter =
                            event != null
                                    && event.getKeyCode() == KeyEvent.KEYCODE_ENTER
                                    && event.getAction() == KeyEvent.ACTION_DOWN;
                    if (actionId == EditorInfo.IME_ACTION_DONE || enter) {
                        saveFavouriteForm();
                        return true;
                    }
                    return false;
                });
        formNameField.input.addTextChangedListener(
                new SimpleWatcher() {
                    @Override
                    public void afterTextChanged(Editable editable) {
                        if (formSubmitted) {
                            updateFormErrors();
                        }
                    }
                });
        formNameField.group = new LinearLayout(this);
        formNameField.group.setOrientation(LinearLayout.VERTICAL);
        formNameField.group.addView(
                formNameField.box,
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, Ui.dp(this, 48)));
        LinearLayout.LayoutParams nameErrorParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        nameErrorParams.topMargin = Ui.dp(this, 2);
        formNameField.group.addView(formNameField.error, nameErrorParams);
        sheetContent.addView(
                formNameField.group,
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        formRecipientField = createFormField(true, "رقم الجوال", 0);
        formRecipientField.input.setText(draft.recipient);
        formRecipientField.input.addTextChangedListener(
                new SimpleWatcher() {
                    @Override
                    public void afterTextChanged(Editable editable) {
                        if (formSubmitted) {
                            updateFormErrors();
                        }
                    }
                });
        ImageView contacts =
                createIconButton(
                        R.drawable.ic_person,
                        "جهات الاتصال",
                        v -> pickContact(PickerTarget.FORM));
        formRecipientField.group = new LinearLayout(this);
        formRecipientField.group.setOrientation(LinearLayout.VERTICAL);
        LinearLayout recipientRow = new LinearLayout(this);
        recipientRow.setOrientation(LinearLayout.HORIZONTAL);
        recipientRow.setGravity(Gravity.CENTER_VERTICAL);
        recipientRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        recipientRow.addView(
                formRecipientField.box,
                new LinearLayout.LayoutParams(0, Ui.dp(this, 48), 1f));
        recipientRow.addView(Ui.spacer(this, 8));
        recipientRow.addView(
                contacts,
                new LinearLayout.LayoutParams(Ui.dp(this, 48), Ui.dp(this, 48)));
        formRecipientField.group.addView(
                recipientRow,
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        LinearLayout.LayoutParams recipientErrorParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        recipientErrorParams.topMargin = Ui.dp(this, 2);
        formRecipientField.group.addView(formRecipientField.error, recipientErrorParams);
        LinearLayout.LayoutParams recipientGroupParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        recipientGroupParams.topMargin = Ui.dp(this, 9);
        sheetContent.addView(formRecipientField.group, recipientGroupParams);

        LinearLayout buttons = new LinearLayout(this);
        buttons.setOrientation(LinearLayout.HORIZONTAL);
        buttons.setGravity(Gravity.CENTER_VERTICAL);
        buttons.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        Button save = Ui.button(this, "حفظ", 16, Ui.CARD, Ui.bold());
        save.setBackground(Ui.rounded(this, Ui.INK, 10, 0, 0));
        save.setOnClickListener(v -> saveFavouriteForm());
        buttons.addView(
                save,
                new LinearLayout.LayoutParams(0, Ui.dp(this, 48), 1f));
        buttons.addView(Ui.spacer(this, 8));
        Button cancel = Ui.button(this, "إلغاء", 16, Ui.INK, Ui.medium());
        cancel.setBackground(Ui.rounded(this, Ui.CARD, 10, 1, Ui.LINE));
        cancel.setOnClickListener(v -> showSheetList());
        buttons.addView(
                cancel,
                new LinearLayout.LayoutParams(0, Ui.dp(this, 48), 1f));
        LinearLayout.LayoutParams buttonsParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        buttonsParams.topMargin = Ui.dp(this, 9);
        sheetContent.addView(buttons, buttonsParams);

        attachFormFocusScroll(formNameField);
        attachFormFocusScroll(formRecipientField);
        updateFormErrors();
        if (focusFormNamePending && sheetDialog != null && sheetDialog.isShowing()) {
            focusFormNamePending = false;
            focusFormName();
        }
    }

    private FormField createFormField(boolean numeric, String hint, int maxLength) {
        FormField field = new FormField();
        field.box = new LinearLayout(this);
        field.box.setOrientation(LinearLayout.HORIZONTAL);
        field.box.setGravity(Gravity.CENTER_VERTICAL);
        field.box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        field.box.setPadding(Ui.dp(this, 12), 0, Ui.dp(this, 12), 0);
        field.background = Ui.rounded(this, Ui.CARD, 10, 1, Ui.LINE);
        field.box.setBackground(field.background);

        EditText input = new EditText(this);
        input.setBackground(null);
        input.setPadding(0, 0, 0, 0);
        input.setTextSize(16);
        input.setTextColor(Ui.INK);
        input.setHintTextColor(Ui.PLACEHOLDER);
        input.setHint(hint);
        input.setSingleLine(true);
        input.setIncludeFontPadding(false);
        input.setSaveEnabled(false);
        input.setGravity(Gravity.RIGHT | Gravity.CENTER_VERTICAL);
        if (numeric) {
            input.setInputType(InputType.TYPE_CLASS_NUMBER);
            input.setTextDirection(View.TEXT_DIRECTION_LTR);
            attachDigitsFilter(input);
        } else {
            input.setInputType(InputType.TYPE_CLASS_TEXT);
            input.setTextDirection(View.TEXT_DIRECTION_RTL);
            if (maxLength > 0) {
                input.setFilters(new InputFilter[] {new InputFilter.LengthFilter(maxLength)});
            }
        }
        field.input = input;
        field.box.addView(
                input,
                new LinearLayout.LayoutParams(
                        0, ViewGroup.LayoutParams.MATCH_PARENT, 1f));

        field.error = Ui.text(this, "", 12, Ui.ERROR, Ui.regular());
        field.error.setGravity(Gravity.RIGHT);
        field.error.setVisibility(View.GONE);
        return field;
    }

    private void attachFormFocusScroll(FormField field) {
        field.input.setOnFocusChangeListener(
                (v, hasFocus) -> {
                    if (hasFocus && sheetScroll != null && field.group != null) {
                        View group = field.group;
                        sheetScroll.post(
                                () ->
                                        sheetScroll.smoothScrollTo(
                                                0, Math.max(0, group.getTop() - Ui.dp(this, 4))));
                    }
                });
    }

    private void updateFormErrors() {
        if (formNameField == null || formRecipientField == null) {
            return;
        }
        FavouriteValidation validation =
                Favourites.validateFavourite(
                        formNameField.input.getText().toString(),
                        formRecipientField.input.getText().toString());
        String nameError = formSubmitted ? validation.name : null;
        String recipientError = formSubmitted ? validation.recipient : null;
        applyFormError(formNameField, nameError);
        applyFormError(formRecipientField, recipientError);
    }

    private void applyFormError(FormField field, String message) {
        int visibility = message == null ? View.GONE : View.VISIBLE;
        if (field.error.getVisibility() != visibility) {
            field.error.setVisibility(visibility);
        }
        if (message != null && !message.contentEquals(field.error.getText())) {
            field.error.setText(message);
        }
        Ui.updateRounded(
                this,
                field.background,
                Ui.CARD,
                10,
                1,
                message == null ? Ui.LINE : Ui.ERROR);
    }

    private void focusFormName() {
        if (formNameField == null) {
            return;
        }
        EditText edit = formNameField.input;
        edit.postDelayed(
                () -> {
                    if (formNameField == null
                            || formNameField.input != edit
                            || sheetDialog == null
                            || !sheetDialog.isShowing()) {
                        return;
                    }
                    edit.requestFocus();
                    InputMethodManager imm =
                            (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
                    if (imm != null) {
                        imm.showSoftInput(edit, InputMethodManager.SHOW_IMPLICIT);
                    }
                },
                120);
    }

    private void hideSheetKeyboard() {
        View focused = sheetDialog == null ? null : sheetDialog.getCurrentFocus();
        if (focused != null) {
            hideKeyboard(focused);
            focused.clearFocus();
        }
        if (sheetRoot != null) {
            hideKeyboard(sheetRoot);
        }
    }

    private void showSheetList() {
        hideSheetKeyboard();
        draft = null;
        formSubmitted = false;
        focusFormNamePending = false;
        formNameField = null;
        formRecipientField = null;
        renderSheet();
    }

    private void openDraft(FavouriteDraft newDraft, boolean focusName) {
        draft = newDraft;
        formSubmitted = false;
        focusFormNamePending = focusName && newDraft.name.trim().isEmpty();
        renderSheet();
    }

    private void saveFavouriteForm() {
        if (formNameField == null || formRecipientField == null || draft == null) {
            return;
        }
        formSubmitted = true;
        String name = formNameField.input.getText().toString();
        String recipient = formRecipientField.input.getText().toString();
        FavouriteValidation validation = Favourites.validateFavourite(name, recipient);
        updateFormErrors();
        if (!validation.valid) {
            return;
        }
        Favourite existing = Favourites.findFavourite(favourites, recipient);
        if (existing != null && !recipient.equals(draft.editing)) {
            Ui.offerEdit(
                    this,
                    existing,
                    () -> {
                        draft = editDraft(existing);
                        formSubmitted = false;
                        focusFormNamePending = false;
                        renderSheet();
                    });
            return;
        }
        if (draft.editing == null) {
            favourites = Favourites.addFavourite(favourites, new Favourite(name, recipient));
        } else {
            favourites =
                    Favourites.updateFavourite(
                            favourites, draft.editing, new Favourite(name, recipient));
        }
        store.saveFavourites(favourites);
        showSheetList();
    }

    private static FavouriteDraft editDraft(Favourite favourite) {
        return new FavouriteDraft(favourite.name, favourite.recipient, favourite.recipient);
    }

    private void fillRecipient(Favourite favourite) {
        setTextProgrammatically(recipientField.input, favourite.recipient);
        lastRecipientText = favourite.recipient;
        recipientTouched = false;
        closeSheet();
        updateMainState();
    }

    private void refill(RecentTransfer entry) {
        Wallet entryWallet = Catalogue.byId(entry.walletId);
        if (entryWallet != null) {
            wallet = entryWallet;
        }
        if (Catalogue.FRIEND.equals(entry.recipientType)
                || Catalogue.MERCHANT.equals(entry.recipientType)) {
            recipientType = entry.recipientType;
        }
        setTextProgrammatically(recipientField.input, entry.recipient);
        lastRecipientText = entry.recipient;
        setTextProgrammatically(amountField.input, entry.amount);
        clearPin();
        recipientTouched = false;
        amountTouched = false;
        closeSheet();
        updateMainState();
    }

    private void favouriteFromRecent(RecentTransfer entry) {
        Favourite existing = Favourites.findFavourite(favourites, entry.recipient);
        if (existing != null) {
            Ui.offerEdit(
                    this, existing, () -> openDraft(editDraft(existing), false));
        } else {
            openDraft(new FavouriteDraft("", entry.recipient, null), true);
        }
    }

    private void showFavouriteActions(Favourite favourite) {
        Ui.favouriteActions(
                this,
                favourite,
                () -> openDraft(editDraft(favourite), false),
                () -> confirmRemoveFavourite(favourite));
    }

    private void confirmRemoveFavourite(Favourite favourite) {
        Ui.confirmDialog(
                this,
                "حذف من المفضلة",
                "هل تريد حذف «" + favourite.name + "»؟",
                "حذف",
                Ui.ERROR,
                () -> {
                    favourites = Favourites.removeFavourite(favourites, favourite.recipient);
                    store.saveFavourites(favourites);
                    if (draft == null && openSheet == SheetMode.FAVOURITES) {
                        renderSheet();
                    }
                });
    }

    private void confirmClearRecent() {
        Ui.confirmDialog(
                this,
                "مسح الكل",
                "هل تريد مسح كل الحوالات الأخيرة؟",
                "مسح",
                Ui.ERROR,
                () -> {
                    recents = Recents.clearRecent();
                    store.saveRecent(recents);
                    if (draft == null && openSheet == SheetMode.RECENT) {
                        renderSheet();
                    }
                });
    }

    private abstract static class SimpleWatcher implements TextWatcher {
        @Override
        public void beforeTextChanged(CharSequence s, int start, int count, int after) {}

        @Override
        public void onTextChanged(CharSequence s, int start, int before, int count) {}
    }
}

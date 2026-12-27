package com.ussdcode.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.DialogInterface;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.ussdcode.app.domain.Favourite;

/** Small view and dialog helpers shared by the screen and the sheets. */
final class Ui {
    static final int INK = 0xFF1C1917;
    static final int MUTED = 0xFF6B7280;
    static final int LINE = 0xFFE6E8EC;
    static final int CARD = 0xFFFFFFFF;
    static final int ERROR = 0xFF9B2C2C;
    static final int PLACEHOLDER = 0xFF9CA3AF;
    static final int CANVAS = 0xFFF3F4F6;

    private static final Typeface REGULAR = Typeface.create("sans-serif", Typeface.NORMAL);
    private static final Typeface MEDIUM = Typeface.create("sans-serif-medium", Typeface.NORMAL);
    private static final Typeface BOLD = Typeface.create("sans-serif", Typeface.BOLD);

    private Ui() {}

    static int dp(Context context, float value) {
        return Math.round(value * context.getResources().getDisplayMetrics().density);
    }

    static Typeface regular() {
        return REGULAR;
    }

    static Typeface medium() {
        return MEDIUM;
    }

    static Typeface bold() {
        return BOLD;
    }

    static GradientDrawable rounded(
            Context context, int fill, float radiusDp, float strokeDp, int strokeColor) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setShape(GradientDrawable.RECTANGLE);
        drawable.setColor(fill);
        drawable.setCornerRadius(dp(context, radiusDp));
        if (strokeDp > 0) {
            drawable.setStroke(dp(context, strokeDp), strokeColor);
        }
        return drawable;
    }

    static GradientDrawable topRounded(Context context, int fill, float radiusDp) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setShape(GradientDrawable.RECTANGLE);
        drawable.setColor(fill);
        float radius = dp(context, radiusDp);
        drawable.setCornerRadii(new float[] {radius, radius, radius, radius, 0, 0, 0, 0});
        return drawable;
    }

    static void updateRounded(
            Context context,
            GradientDrawable drawable,
            int fill,
            float radiusDp,
            float strokeDp,
            int strokeColor) {
        drawable.setColor(fill);
        drawable.setCornerRadius(dp(context, radiusDp));
        drawable.setStroke(strokeDp > 0 ? dp(context, strokeDp) : 0, strokeColor);
    }

    static TextView text(
            Context context, String value, float sizeSp, int color, Typeface typeface) {
        TextView view = new TextView(context);
        view.setText(value);
        view.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp);
        view.setTextColor(color);
        view.setTypeface(typeface);
        view.setIncludeFontPadding(false);
        return view;
    }

    static ImageView icon(Context context, int res, int sizeDp, int color) {
        ImageView view = new ImageView(context);
        view.setImageResource(res);
        view.setColorFilter(color);
        view.setScaleType(ImageView.ScaleType.FIT_CENTER);
        view.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        view.setLayoutParams(new LinearLayout.LayoutParams(dp(context, sizeDp), dp(context, sizeDp)));
        return view;
    }

    static View spacer(Context context, int widthDp) {
        View view = new View(context);
        view.setLayoutParams(new LinearLayout.LayoutParams(dp(context, widthDp), 1));
        return view;
    }

    static int selectableBackground(Context context) {
        TypedValue value = new TypedValue();
        context.getTheme().resolveAttribute(android.R.attr.selectableItemBackground, value, true);
        return value.resourceId;
    }

    static int selectableBorderlessBackground(Context context) {
        TypedValue value = new TypedValue();
        context.getTheme()
                .resolveAttribute(android.R.attr.selectableItemBackgroundBorderless, value, true);
        return value.resourceId;
    }

    static LinearLayout.LayoutParams matchWrap() {
        return new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
    }

    static LinearLayout.LayoutParams matchHeight(int heightDp, Context context) {
        return new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(context, heightDp));
    }

    static LinearLayout.LayoutParams weightWrap(float weight) {
        return new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, weight);
    }

    static LinearLayout.LayoutParams weightHeight(float weight, int heightDp, Context context) {
        return new LinearLayout.LayoutParams(0, dp(context, heightDp), weight);
    }

    static Button button(
            Context context, String label, float sizeSp, int textColor, Typeface typeface) {
        Button button = new Button(context);
        button.setText(label);
        button.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp);
        button.setTextColor(textColor);
        button.setTypeface(typeface);
        button.setAllCaps(false);
        button.setMinWidth(0);
        button.setMinHeight(0);
        button.setMinimumWidth(0);
        button.setMinimumHeight(0);
        button.setPadding(0, 0, 0, 0);
        button.setStateListAnimator(null);
        button.setGravity(Gravity.CENTER);
        button.setIncludeFontPadding(false);
        return button;
    }

    static AlertDialog errorDialog(Activity activity, String title, String message) {
        AlertDialog dialog =
                new AlertDialog.Builder(activity, android.R.style.Theme_Material_Light_Dialog_Alert)
                        .setTitle(title)
                        .setMessage(message)
                        .setPositiveButton("حسناً", null)
                        .create();
        dialog.setOnShowListener(
                ignored -> {
                    Button positive = dialog.getButton(DialogInterface.BUTTON_POSITIVE);
                    if (positive != null) {
                        positive.setTextColor(INK);
                    }
                });
        showRtl(dialog);
        return dialog;
    }

    static AlertDialog confirmDialog(
            Activity activity,
            String title,
            String message,
            String positiveLabel,
            int positiveColor,
            Runnable onPositive) {
        AlertDialog dialog =
                new AlertDialog.Builder(activity, android.R.style.Theme_Material_Light_Dialog_Alert)
                        .setTitle(title)
                        .setMessage(message)
                        .setNegativeButton("إلغاء", null)
                        .setPositiveButton(
                                positiveLabel,
                                (d, which) -> {
                                    if (onPositive != null) {
                                        onPositive.run();
                                    }
                                })
                        .create();
        dialog.setOnShowListener(
                ignored -> {
                    Button positive = dialog.getButton(DialogInterface.BUTTON_POSITIVE);
                    if (positive != null) {
                        positive.setTextColor(positiveColor);
                    }
                });
        showRtl(dialog);
        return dialog;
    }

    static void offerEdit(Activity activity, Favourite existing, Runnable onEdit) {
        AlertDialog dialog =
                new AlertDialog.Builder(activity, android.R.style.Theme_Material_Light_Dialog_Alert)
                        .setTitle("الرقم محفوظ")
                        .setMessage("هذا الرقم محفوظ باسم «" + existing.name + "». هل تريد تعديله؟")
                        .setNegativeButton("إلغاء", null)
                        .setPositiveButton(
                                "تعديل",
                                (d, which) -> {
                                    if (onEdit != null) {
                                        onEdit.run();
                                    }
                                })
                        .create();
        dialog.setOnShowListener(
                ignored -> {
                    Button positive = dialog.getButton(DialogInterface.BUTTON_POSITIVE);
                    if (positive != null) {
                        positive.setTextColor(INK);
                    }
                });
        showRtl(dialog);
    }

    static void favouriteActions(
            Activity activity,
            Favourite favourite,
            Runnable onEdit,
            Runnable onDelete) {
        AlertDialog dialog =
                new AlertDialog.Builder(activity, android.R.style.Theme_Material_Light_Dialog_Alert)
                        .setTitle(favourite.name)
                        .setMessage(favourite.recipient)
                        .setNegativeButton("إلغاء", null)
                        .setNeutralButton(
                                "حذف",
                                (d, which) -> {
                                    if (onDelete != null) {
                                        onDelete.run();
                                    }
                                })
                        .setPositiveButton(
                                "تعديل",
                                (d, which) -> {
                                    if (onEdit != null) {
                                        onEdit.run();
                                    }
                                })
                        .create();
        dialog.setOnShowListener(
                ignored -> {
                    Button neutral = dialog.getButton(DialogInterface.BUTTON_NEUTRAL);
                    if (neutral != null) {
                        neutral.setTextColor(ERROR);
                    }
                    Button positive = dialog.getButton(DialogInterface.BUTTON_POSITIVE);
                    if (positive != null) {
                        positive.setTextColor(INK);
                    }
                });
        showRtl(dialog);
    }

    private static void showRtl(AlertDialog dialog) {
        dialog.show();
        if (dialog.getWindow() != null) {
            dialog.getWindow().getDecorView().setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        }
    }
}

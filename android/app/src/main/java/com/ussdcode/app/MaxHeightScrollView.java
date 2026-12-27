package com.ussdcode.app;

import android.content.Context;
import android.widget.ScrollView;

/** A ScrollView that wraps its content up to a maximum height, then scrolls. */
final class MaxHeightScrollView extends ScrollView {
    private int maxHeight = Integer.MAX_VALUE;

    MaxHeightScrollView(Context context) {
        super(context);
        setVerticalScrollBarEnabled(false);
        setOverScrollMode(OVER_SCROLL_IF_CONTENT_SCROLLS);
    }

    void setMaxHeight(int pixels) {
        if (pixels != maxHeight) {
            maxHeight = Math.max(0, pixels);
            requestLayout();
        }
    }

    @Override
    protected void onMeasure(int widthMeasureSpec, int heightMeasureSpec) {
        int limit = maxHeight;
        if (MeasureSpec.getMode(heightMeasureSpec) != MeasureSpec.UNSPECIFIED) {
            limit = Math.min(limit, MeasureSpec.getSize(heightMeasureSpec));
        }
        super.onMeasure(widthMeasureSpec, MeasureSpec.makeMeasureSpec(limit, MeasureSpec.AT_MOST));
    }
}

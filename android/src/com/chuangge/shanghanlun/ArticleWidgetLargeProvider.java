package com.chuangge.shanghanlun;

/** Large 4x4 widget variant for longer readings. */
public class ArticleWidgetLargeProvider extends ArticleWidgetProvider {
    @Override
    protected int layoutResource() {
        return R.layout.widget_article_large;
    }

    @Override
    protected int bodyMaxLines(int heightDp) {
        if (heightDp >= 420) return 18;
        if (heightDp >= 340) return 14;
        if (heightDp >= 270) return 11;
        if (heightDp >= 210) return 8;
        return 6;
    }
}
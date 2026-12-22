package com.chuangge.shanghanlun;

/** Compact 3x1 widget variant. */
public class ArticleWidgetSmallProvider extends ArticleWidgetProvider {
    @Override
    protected int layoutResource() {
        return R.layout.widget_article_small;
    }

    @Override
    protected int bodyMaxLines(int heightDp) {
        if (heightDp >= 145) return 4;
        if (heightDp >= 115) return 3;
        if (heightDp >= 90) return 2;
        return 1;
    }
}
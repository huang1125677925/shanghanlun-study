package com.chuangge.shanghanlun;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

/** Offline, resizable random Shang Han Lun article widget (medium / default). */
public class ArticleWidgetProvider extends AppWidgetProvider {
    public static final String EXTRA_ARTICLE_ID = "com.chuangge.shanghanlun.extra.ARTICLE_ID";
    private static final String ACTION_NEXT = "com.chuangge.shanghanlun.action.WIDGET_NEXT";
    private static final String PREFS = "article_widget";
    private static final String KEY_PREFIX = "article_";
    private static final Random RANDOM = new Random();
    private static List<Article> cache;

    protected int layoutResource() {
        return R.layout.widget_article;
    }

    protected int bodyMaxLines(int heightDp) {
        if (heightDp >= 300) return 14;
        if (heightDp >= 210) return 10;
        if (heightDp >= 155) return 7;
        return 5;
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) updateWidget(context, manager, id, true);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (!ACTION_NEXT.equals(intent.getAction())) return;
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (id != AppWidgetManager.INVALID_APPWIDGET_ID) {
            updateWidget(context, manager, id, true);
        } else {
            int[] ids = manager.getAppWidgetIds(new ComponentName(context, getClass()));
            for (int widgetId : ids) updateWidget(context, manager, widgetId, true);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        updateWidget(context, manager, id, false);
    }

    @Override
    public void onDeleted(Context context, int[] ids) {
        SharedPreferences.Editor editor = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        for (int id : ids) editor.remove(KEY_PREFIX + id);
        editor.apply();
    }

    private void updateWidget(Context context, AppWidgetManager manager, int widgetId, boolean random) {
        List<Article> articles = loadArticles(context);
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String key = KEY_PREFIX + widgetId;
        int previousId = prefs.getInt(key, -1);
        Article article = random ? pick(articles, previousId) : find(articles, previousId);
        prefs.edit().putInt(key, article.id).apply();

        RemoteViews views = new RemoteViews(context.getPackageName(), layoutResource());
        views.setTextViewText(R.id.widget_article_title, "第 " + article.id + " 条");
        views.setTextViewText(R.id.widget_section, article.section);
        views.setTextViewText(R.id.widget_article_text, article.text);
        views.setTextViewText(R.id.widget_formula, article.formulas.length() > 0 ? article.formulas : "随机修习 · 点击读全文");
        views.setContentDescription(R.id.widget_root, "第" + article.id + "条，点击打开条文详情");
        views.setContentDescription(R.id.widget_next, "随机换一条伤寒论条文");

        Bundle options = manager.getAppWidgetOptions(widgetId);
        int height = options == null ? 0 : options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
        views.setInt(R.id.widget_article_text, "setMaxLines", bodyMaxLines(height));

        Intent open = new Intent(context, MainActivity.class);
        open.setAction(Intent.ACTION_VIEW);
        open.setData(Uri.parse("shanghanlun://article/" + article.id + "?widget=" + widgetId));
        open.putExtra(EXTRA_ARTICLE_ID, article.id);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openPending = PendingIntent.getActivity(context, widgetId * 1000 + article.id, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, openPending);
        views.setOnClickPendingIntent(R.id.widget_article_text, openPending);
        views.setOnClickPendingIntent(R.id.widget_article_title, openPending);

        Intent next = new Intent(context, getClass());
        next.setAction(ACTION_NEXT);
        next.setData(Uri.parse("shanghanlun://widget/next/" + widgetId));
        next.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId);
        PendingIntent nextPending = PendingIntent.getBroadcast(context, widgetId, next,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_next, nextPending);
        manager.updateAppWidget(widgetId, views);
    }

    private static Article pick(List<Article> articles, int previousId) {
        if (articles.size() == 1) return articles.get(0);
        int oldIndex = -1;
        for (int i = 0; i < articles.size(); i++) {
            if (articles.get(i).id == previousId) { oldIndex = i; break; }
        }
        if (oldIndex < 0) return articles.get(RANDOM.nextInt(articles.size()));
        int index = RANDOM.nextInt(articles.size() - 1);
        if (index >= oldIndex) index++;
        return articles.get(index);
    }

    private static Article find(List<Article> articles, int id) {
        for (Article article : articles) if (article.id == id) return article;
        return pick(articles, -1);
    }

    private static synchronized List<Article> loadArticles(Context context) {
        if (cache != null) return cache;
        try {
            InputStream input = context.getAssets().open("widget_articles.json");
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            int count;
            while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            input.close();
            JSONArray array = new JSONObject(new String(output.toByteArray(), "UTF-8")).getJSONArray("articles");
            List<Article> result = new ArrayList<>(array.length());
            for (int i = 0; i < array.length(); i++) {
                JSONObject item = array.getJSONObject(i);
                result.add(new Article(item.getInt("id"), item.getString("text"),
                        item.getString("section"), item.optString("formulas", "")));
            }
            cache = result;
        } catch (Exception ignored) {
            cache = Collections.singletonList(new Article(1,
                    "太阳之为病，脉浮，头项强痛而恶寒。", "太阳病·上篇", ""));
        }
        return cache;
    }

    private static final class Article {
        final int id;
        final String text;
        final String section;
        final String formulas;
        Article(int id, String text, String section, String formulas) {
            this.id = id;
            this.text = text;
            this.section = section;
            this.formulas = formulas;
        }
    }
}
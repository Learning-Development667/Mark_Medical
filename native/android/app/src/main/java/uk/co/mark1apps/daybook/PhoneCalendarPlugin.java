package uk.co.mark1apps.daybook;

import android.Manifest;
import android.content.ContentProviderOperation;
import android.content.ContentProviderResult;
import android.content.ContentValues;
import android.database.Cursor;
import android.graphics.Color;
import android.provider.CalendarContract;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "PhoneCalendar",
    permissions = {
        @Permission(alias = "calendar", strings = { Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR })
    }
)
public class PhoneCalendarPlugin extends Plugin {

    private static final long DAY = 86400000L;

    @PluginMethod
    public void calendars(PluginCall call) {
        if (getPermissionState("calendar") == PermissionState.GRANTED) list(call);
        else requestPermissionForAlias("calendar", call, "answered");
    }

    @PermissionCallback
    private void answered(PluginCall call) {
        if (getPermissionState("calendar") == PermissionState.GRANTED) list(call);
        else call.resolve(new JSObject().put("allowed", false));
    }

    private void list(PluginCall call) {
        String[] columns = {
            CalendarContract.Calendars._ID,
            CalendarContract.Calendars.CALENDAR_DISPLAY_NAME,
            CalendarContract.Calendars.ACCOUNT_NAME,
            CalendarContract.Calendars.ACCOUNT_TYPE,
            CalendarContract.Calendars.CALENDAR_COLOR
        };
        String where =
            CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL + " >= " + CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR +
            " AND " + CalendarContract.Calendars.VISIBLE + " = 1";
        String order = CalendarContract.Calendars.IS_PRIMARY + " DESC, " + CalendarContract.Calendars.CALENDAR_DISPLAY_NAME + " COLLATE NOCASE";
        JSArray found = new JSArray();
        try (Cursor c = getContext().getContentResolver().query(CalendarContract.Calendars.CONTENT_URI, columns, where, null, order)) {
            while (c != null && c.moveToNext()) {
                JSObject one = new JSObject();
                one.put("id", c.getString(0));
                one.put("name", c.getString(1));
                one.put("account", CalendarContract.ACCOUNT_TYPE_LOCAL.equals(c.getString(3)) ? "" : c.getString(2));
                one.put("colour", String.format("#%06X", 0xFFFFFF & (c.isNull(4) ? Color.GRAY : c.getInt(4))));
                found.put(one);
            }
        } catch (Exception e) {
            call.reject("The calendars could not be read", e);
            return;
        }
        call.resolve(new JSObject().put("allowed", true).put("calendars", found));
    }

    @PluginMethod
    public void add(PluginCall call) {
        if (getPermissionState("calendar") != PermissionState.GRANTED) {
            call.resolve(new JSObject().put("allowed", false).put("added", 0));
            return;
        }
        try {
            long calendar = Long.parseLong(call.getString("calendar", ""));
            JSArray events = call.getArray("events");
            ArrayList<ContentProviderOperation> batch = new ArrayList<>();
            for (int i = 0; i < events.length(); i++) {
                JSONObject e = events.getJSONObject(i);
                boolean allDay = e.isNull("start");
                ContentValues v = new ContentValues();
                v.put(CalendarContract.Events.CALENDAR_ID, calendar);
                v.put(CalendarContract.Events.TITLE, e.getString("title"));
                v.put(CalendarContract.Events.ALL_DAY, allDay ? 1 : 0);
                v.put(CalendarContract.Events.DTSTART, allDay ? e.getLong("day") : e.getLong("start"));
                v.put(CalendarContract.Events.DTEND, allDay ? e.getLong("day") + DAY : e.getLong("end"));
                v.put(CalendarContract.Events.EVENT_TIMEZONE, allDay ? "UTC" : e.getString("zone"));
                v.put(CalendarContract.Events.AVAILABILITY, allDay ? CalendarContract.Events.AVAILABILITY_FREE : CalendarContract.Events.AVAILABILITY_BUSY);
                batch.add(ContentProviderOperation.newInsert(CalendarContract.Events.CONTENT_URI).withValues(v).build());
            }
            ContentProviderResult[] done = getContext().getContentResolver().applyBatch(CalendarContract.AUTHORITY, batch);
            call.resolve(new JSObject().put("allowed", true).put("added", done.length));
        } catch (Exception e) {
            call.reject("The sessions could not be added", e);
        }
    }
}

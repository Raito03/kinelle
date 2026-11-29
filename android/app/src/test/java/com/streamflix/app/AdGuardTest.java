package com.streamflix.app;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.io.IOException;
import java.io.StringReader;
import org.junit.Test;

public class AdGuardTest {

    private static boolean blocks(String scheme, String host, boolean mainFrame) {
        return NavigationPolicy.shouldBlock(scheme, host, mainFrame, "localhost");
    }

    @Test
    public void onlyTheAppCanBeTheFullPage() {
        assertFalse(blocks("http", "localhost", true));
        assertTrue(blocks("https", "ads.example.com", true));
        assertTrue(blocks("https", "videasy.xyz", true));
        assertTrue(blocks("intent", null, true));
        assertTrue(blocks("market", "details", true));
        assertTrue(blocks("data", null, true));
    }

    @Test
    public void playerFramesLoadButCannotLeaveTheApp() {
        assertFalse(blocks("https", "vidspark.to", false));
        assertFalse(blocks("about", null, false));
        assertFalse(blocks("blob", null, false));
        assertTrue(blocks("intent", null, false));
        assertTrue(blocks("market", "details", false));
        assertTrue(blocks("tel", null, false));
    }

    @Test
    public void parsesDomainRulesAndExceptions() throws IOException {
        AdRules rules = AdRules.parse(new StringReader(String.join("\n",
            "! comment",
            "||badads.test^",
            "||tracker.test^$third-party",
            "||scripted.test^$script,domain=x.test",
            "||pathrule.test/ads/",
            "@@||good.badads.test^",
            "||videasy.xyz^",
            "##.ad-banner")));
        assertTrue(rules.isBlocked("badads.test"));
        assertTrue(rules.isBlocked("cdn.badads.test"));
        assertTrue(rules.isBlocked("tracker.test"));
        assertFalse(rules.isBlocked("good.badads.test"));
        assertFalse(rules.isBlocked("scripted.test"));
        assertFalse(rules.isBlocked("pathrule.test"));
        assertFalse(rules.isBlocked("notbadads.test"));
        assertFalse("player hosts are protected", rules.isBlocked("videasy.xyz"));
        assertFalse(rules.isBlocked(null));
    }

    @Test
    public void seedListWorksBeforeAnyDownload() {
        assertTrue(AdRules.seed().isBlocked("stats.g.doubleclick.net"));
        assertFalse(AdRules.seed().isBlocked("player.vidlove.cc"));
    }

    @Test
    public void videoRequestsAreRecognisedByPath() {
        assertTrue(GuardStats.isMedia("/hls/master.m3u8"));
        assertTrue(GuardStats.isMedia("/seg/720p/00012.TS?token=abc"));
        assertTrue(GuardStats.isMedia("/v/chunk-3.m4s#t=1"));
        assertFalse(GuardStats.isMedia("/embed/tv/1396/1/1"));
        assertFalse(GuardStats.isMedia("/assets/player.js?v=.mp4"));
        assertFalse(GuardStats.isMedia(null));
    }
}

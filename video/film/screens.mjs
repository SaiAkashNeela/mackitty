/** Three real screenshots of the app from its README, and the dashboard and menu bar popover of the site's live app preview. */
export const APP = { serve: "../../website", locale: "en-US", timezone: "Europe/London", now: "2026-12-14T09:41:00Z" };
export const PLAYS = {
  site: {
    device: "laptop", path: "/", settle: 2500,
    play: async (s) => {
      await s.page.addStyleTag({ content: "header,.site-header,nav{visibility:hidden!important}" });
      await s.page.locator("#tray-toggle-btn").click();
      await s.wait(700);
      await s.cut("tray", "#tray-popover");
    },
  },
};
const win = (path, marks) => ({ path, w: 1120, h: 766, marks });
export const IMAGES = {
  review: win("../../docs/screenshots/scan-results.png", {
    row0: { x: 91, y: 379, w: 938, h: 101 }, row1: { x: 91, y: 482, w: 938, h: 84 }, row2: { x: 91, y: 568, w: 938, h: 79 },
    clean: { x: 882, y: 684, w: 132, h: 35 },
  }),
  apps: win("../../docs/screenshots/apps.png"),
  speed: win("../../docs/screenshots/speed.png"),
  logo: { path: "../../website/assets/logo-256.png", w: 256, h: 256 },
};

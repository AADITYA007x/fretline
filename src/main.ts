import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "./style.css";
import { initSession } from "./cloud/session";
import { initSync } from "./cloud/sync";
import { initBack } from "./ui/back";
import { initEntry, whenEntryOpens } from "./ui/entry";
import { initMenu } from "./ui/menu";
import { initNav } from "./ui/nav";
import { initSheets } from "./ui/sheets";
import { initTheme } from "./ui/theme";
import { initSelects, themeSelects } from "./ui/select";
import { initToast } from "./ui/toast";
import { initUpdate } from "./ui/update";
import { initTuner, stopTuner } from "./tuner/ui";
import { initMetronome } from "./tuner/metronome";
import { initLessons } from "./lessons/ui";
import { initLearn } from "./learn/ui";

initBack();
initSheets();
initToast();
initEntry();
whenEntryOpens(stopTuner);
initTheme();
initMenu();
initTuner();
initMetronome();
initLessons();
initLearn();
initSelects();
themeSelects(["lesson-speed", "pr-from", "pr-to"]);
initNav(); // after the tuner, so it hears which section opens first
initUpdate();
initSync();
initSession(); // last: its first auth event fills in the account

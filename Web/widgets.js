(function(){"use strict";const modules={
"01-clock.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = exports.className = exports.refreshFrequency = exports.updateState = exports.command = exports.initialState = void 0;
const layout_jsx_1 = require("./lib/layout.jsx");
const uebersicht_1 = require("uebersicht");
const dataRoot = '"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const helper = '"$HOME/Library/Application Support/Jiji Desktop/Jiji Calendar.app"';
let lastRead = 0, lastLaunch = 0;
exports.initialState = { now: Date.now(), calendar: { status: 'loading', days: {} } };
const command = dispatch => {
    const now = Date.now();
    dispatch({ type: 'tick', now });
    if (now - lastLaunch >= 300000) {
        lastLaunch = now;
        (0, uebersicht_1.run)('/usr/bin/open -g ' + helper).catch(() => { });
    }
    if (now - lastRead >= 10000) {
        lastRead = now;
        (0, uebersicht_1.run)('/bin/cat ' + dataRoot + '/calendar-days.json').then(output => {
            try {
                const data = JSON.parse(output);
                if (data && typeof data.days === 'object' && data.days !== null)
                    dispatch({ type: 'calendar', data });
            }
            catch (e) { }
        }).catch(() => { });
    }
};
exports.command = command;
const updateState = (e, s) => e.type === 'tick' ? { ...s, now: e.now } : e.type === 'calendar' ? { ...s, calendar: e.data } : s;
exports.updateState = updateState;
const dateKey = (y, m, d) => [String(y), String(m + 1).padStart(2, '0'), String(d).padStart(2, '0')].join('-');
// Open Calendar at a local date without passing locale-dependent date strings.
const openCalendarDate = (y, m, d, view = 'day view') => {
    if (document.documentElement.getAttribute('data-jiji-layout-edit') === '1')
        return;
    if (![y, m, d].every(Number.isInteger) || y < 1 || y > 9999 || m < 0 || m > 11 || d < 1 || d > 31)
        return;
    const date = new Date(y, m, d, 12, 0, 0);
    if (date.getFullYear() !== y || date.getMonth() !== m || date.getDate() !== d)
        return;
    const mode = view === 'month view' ? 'month view' : 'day view';
    const script = `var cal = Application("Calendar"); cal.activate(); cal.switchView({to: "${mode}"}); cal.viewCalendar({at: new Date(${y}, ${m}, ${d}, 12, 0, 0)});`;
    return (0, uebersicht_1.run)("/usr/bin/osascript -l JavaScript -e '" + script + "'").catch(error => {
        console.error('Jiji Calendar 날짜 이동 실패 (자동화 권한 확인):', error);
        return (0, uebersicht_1.run)('/usr/bin/open -a Calendar').catch(e => console.error(e));
    });
};
const statusLabel = s => ({ ok: '일정이 있는 날에 점이 표시됩니다', loading: '캘린더 연결 중', denied: '시스템 설정에서 Jiji Calendar의 캘린더 접근을 허용하세요', error: '캘린더 읽기 실패', unsupported: 'macOS 14 이상 필요' }[s] || '캘린더 연결 중');
exports.refreshFrequency = 1000;
exports.className = `top:28px; font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif; color:#f8f1f7; width:320px; right:110px; text-shadow:0 1px 2px #182b5530; .glass{box-sizing:border-box;position:relative;overflow:hidden;border-radius:21px;border:1px solid rgba(235,244,255,.26);box-shadow:0 8px 24px #11234344,inset 0 1px 1px #ffffff26,inset 0 -1px 1px #ffffff12;} button{font:inherit;cursor:pointer;color:inherit;border:0;} button:focus-visible,input:focus-visible{outline:2px solid #fbc5d1;outline-offset:2px;}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;}.glass{height:156px;}.calendar{padding:11px 12px;background:linear-gradient(155deg,#426ba3d9 0%,#506c9bd9 62%,#b0809dd9 100%);}.scenery{position:absolute;bottom:0;left:0;width:100%;height:39px;background:url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMjAgOTAiPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iaCIgeDI9IjAiIHkyPSIxIj48c3RvcCBzdG9wLWNvbG9yPSIjMjUzZTcwIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTgyZDUyIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHBhdGggZD0iTTAgOTBWNzhMMTMgNzAgMjMgNzUgMzYgNTggNDkgNzAgNjEgNjIgNzEgNzMgODYgNjUgMTAxIDczIDExMiA2MiAxMzAgNzIgMTQ1IDU3IDE1OCA3MCAxNzMgNjQgMTg1IDcxIDE5OSA1MSAyMTUgNjQgMjI2IDUwIDI0MCA2MSAyNTEgNDggMjY4IDU2IDI4MCAzOCAyOTQgNTQgMzA5IDQwIDMyMCA0NlY5MFoiIGZpbGw9IiMzOTRkODAiIG9wYWNpdHk9Ii42NSIvPjxwYXRoIGQ9Ik0wIDkwVjg2SDE0Vjc2TDI1IDY4IDM2IDc2VjkwSDQ4VjgwTDU4IDcxIDcyIDgwVjkwSDg4Vjc5TDEwMSA2NyAxMTQgNzlWOTBIMTI4Vjc4TDE0MyA2OCAxNTggNzhWOTBIMTc0VjcyTDE4OSA2MCAyMDUgNzJWOTBIMjE2VjY0TDIzMCA1MiAyNDQgNjRWOTBIMjUyVjQxSDI1OFYzMUwyNjYgMTAgMjc0IDMxVjQxSDI4MFY5MEgyODdWNjVMMzAzIDQ5IDMyMCA2NVY5MFoiIGZpbGw9IiMxYzMxNTgiLz48ZyBmaWxsPSIjZjdiZjg3IiBvcGFjaXR5PSIuOSI+PHJlY3QgeD0iMjQiIHk9Ijc5IiB3aWR0aD0iMyIgaGVpZ2h0PSI1Ii8+PHJlY3QgeD0iMTAxIiB5PSI4MSIgd2lkdGg9IjQiIGhlaWdodD0iNSIvPjxyZWN0IHg9IjE0MSIgeT0iODAiIHdpZHRoPSI0IiBoZWlnaHQ9IjUiLz48cmVjdCB4PSIxODYiIHk9Ijc0IiB3aWR0aD0iNSIgaGVpZ2h0PSI3Ii8+PHJlY3QgeD0iMjI4IiB5PSI2OSIgd2lkdGg9IjUiIGhlaWdodD0iOCIvPjxyZWN0IHg9IjI2MyIgeT0iNDgiIHdpZHRoPSI2IiBoZWlnaHQ9IjkiLz48Y2lyY2xlIGN4PSIyNjYiIGN5PSIzNyIgcj0iMyIvPjxyZWN0IHg9IjMwMCIgeT0iNzAiIHdpZHRoPSI1IiBoZWlnaHQ9IjgiLz48L2c+PC9zdmc+) center bottom/100% auto no-repeat;opacity:.84;pointer-events:none;}.month{position:relative;font-size:13px;font-weight:650;margin-bottom:7px;}.days{position:relative;display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:16px;text-align:center;font-size:10px;font-weight:500;}.days span{display:grid;place-items:center;}.dow{font-size:9px;opacity:.72;}.today{background:#83b8ef;border-radius:50%;color:#fff;box-shadow:0 2px 6px #27457255;font-weight:700;width:17px;height:17px;justify-self:center;}.clock{display:flex;align-items:center;justify-content:center;background:linear-gradient(150deg,#315c93d9,#244675db);}.clock svg{filter:drop-shadow(0 4px 6px #152b4a55);}.digital{position:absolute;bottom:5px;font-size:10px;letter-spacing:1px;opacity:.75;}.open{background:transparent;text-align:left;padding:0;display:block;width:100%;}
.days .day{position:relative;line-height:1;}.days button.day{display:grid;place-items:center;background:transparent;padding:0;min-width:0;min-height:0;box-sizing:border-box;border-radius:5px;text-shadow:inherit;}.days button.today{background:#83b8ef;border-radius:50%;font-weight:700;}.days button.day:hover{background:#ffffff24;}.days button.today:hover{background:#9cc9f5;}.days button.day:active{background:#ffffff40;}.days button.day:focus-visible{outline:1px solid #fbc5d1;outline-offset:-1px;}.days button.has-event{padding-bottom:2px;}.days .has-event:after{content:"";position:absolute;bottom:-1px;left:50%;width:3px;height:3px;border-radius:50%;background:#ffd6af;transform:translateX(-50%);box-shadow:0 0 3px #ffccae88;}.days .today.has-event:after{background:#fff4d9;bottom:0;}.days .has-event{padding-bottom:2px;box-sizing:border-box;}.calendar-status{float:right;font-size:9px;font-weight:400;color:#ffe2bd;}
${layout_jsx_1.layoutCSS}
`;
const calendarLayout = (0, layout_jsx_1.makeLayout)('calendar', '달력');
const clockLayout = (0, layout_jsx_1.makeLayout)('clock', '시계');
const render = (state) => {
    const data = state.calendar || { status: "loading", days: {} }, days = data.status === "ok" ? data.days : {}, now = new Date(state.now || Date.now()), y = now.getFullYear(), m = now.getMonth(), d = now.getDate(), off = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate();
    const point = (a, r) => [65 + Math.sin(a * Math.PI / 180) * r, 65 - Math.cos(a * Math.PI / 180) * r];
    const hand = (a, r, w, c) => { const [x, z] = point(a, r); return React.createElement("line", { x1: "65", y1: "65", x2: x, y2: z, stroke: c, strokeWidth: w, strokeLinecap: "round" }); };
    const pad = x => String(x).padStart(2, '0');
    return React.createElement("div", { className: "grid jiji-clock-grid" },
        React.createElement(layout_jsx_1.Movable, { layout: calendarLayout },
            React.createElement("div", { className: "glass calendar" },
                React.createElement("div", { className: "scenery" }),
                React.createElement("button", { className: "month open", title: statusLabel(data.status) + " · 캘린더 열기", onClick: () => openCalendarDate(y, m, d, 'month view') },
                    y,
                    "\uB144 ",
                    m + 1,
                    "\uC6D4",
                    data.status !== "ok" ? React.createElement("span", { className: "calendar-status", title: statusLabel(data.status) }, data.status === "loading" ? "…" : "!") : null),
                React.createElement("div", { className: "days" },
                    ['일', '월', '화', '수', '목', '금', '토'].map((x, i) => React.createElement("span", { key: 'w' + i, className: "dow" }, x)),
                    Array.from({ length: Math.ceil((off + n) / 7) * 7 }, (_, i) => i - off + 1).map((x, i) => { const valid = x > 0 && x <= n, count = valid ? Number(days[dateKey(y, m, x)] || 0) : 0; return valid ? React.createElement("button", { type: "button", key: i, className: 'day ' + (x === d ? 'today ' : '') + (count > 0 ? 'has-event' : ''), title: `${m + 1}월 ${x}일 · ${data.status === "ok" ? `일정 ${count}개 · ` : ""}캘린더 열기`, "aria-label": `${y}년 ${m + 1}월 ${x}일 캘린더 열기`, onClick: () => openCalendarDate(y, m, x) }, x) : React.createElement("span", { key: i, "aria-hidden": "true" }); })))),
        React.createElement(layout_jsx_1.Movable, { layout: clockLayout },
            React.createElement("div", { className: "glass clock" },
                React.createElement("svg", { viewBox: "0 0 130 130", width: "135", height: "135", "aria-label": "\uC544\uB0A0\uB85C\uADF8 \uC2DC\uACC4" },
                    React.createElement("defs", null,
                        React.createElement("radialGradient", { id: "jiji-dial" },
                            React.createElement("stop", { stopColor: "#fff5e9" }),
                            React.createElement("stop", { offset: "1", stopColor: "#e9d7c8" }))),
                    React.createElement("circle", { cx: "65", cy: "65", r: "61", fill: "url(#jiji-dial)", stroke: "#f5e7d7", strokeWidth: "1.5" }),
                    Array.from({ length: 60 }, (_, i) => { const [x1, y1] = point(i * 6, i % 5 === 0 ? 52 : 56), [x2, y2] = point(i * 6, 59); return React.createElement("line", { key: i, x1: x1, y1: y1, x2: x2, y2: y2, stroke: "#77675e", strokeWidth: i % 5 === 0 ? 1.2 : .6, opacity: ".7" }); }),
                    Array.from({ length: 12 }, (_, i) => i + 1).map(x => { const [a, b] = point(x * 30, 44); return React.createElement("text", { key: x, x: a, y: b + 4, fill: "#40352f", textAnchor: "middle", fontSize: "12", fontWeight: "600" }, x); }),
                    hand(now.getHours() * 30 + now.getMinutes() * .5, 27, 4.5, '#3c3737'),
                    hand(now.getMinutes() * 6 + now.getSeconds() * .1, 48, 3, '#3c3737'),
                    hand(now.getSeconds() * 6, 51, 1.1, '#df863c'),
                    React.createElement("circle", { cx: "65", cy: "65", r: "3", fill: "#d98b45", stroke: "#76573f" })),
                React.createElement("div", { className: "digital" },
                    pad(now.getHours()),
                    ":",
                    pad(now.getMinutes())))));
};
exports.render = render;

},
"02-today.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = exports.className = exports.updateState = exports.refreshFrequency = exports.command = exports.initialState = void 0;
const layout_jsx_1 = require("./lib/layout.jsx");
const uebersicht_1 = require("uebersicht");
const dir = '"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const file = dir + '/tasks.json';
const quote = s => "'" + s.replace(/'/g, "'\"'\"'") + "'";
const read = '/bin/cat ' + file + ' 2>/dev/null || /bin/echo "[]"';
const dateKey = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const calendarFile = dir + '/calendar-today.json';
const readCalendar = '/bin/cat ' + calendarFile + ' 2>/dev/null || /bin/echo "{}"';
const readReminders = '/bin/cat ' + dir + '/reminders-today.json 2>/dev/null || /bin/echo "{}"';
const parseReminders = output => { try {
    const x = JSON.parse(output);
    return { ...x, items: Array.isArray(x.items) ? x.items.filter(e => e && typeof e.title === 'string' && Number.isFinite(e.due)) : [] };
}
catch (e) {
    return { status: 'error', items: [] };
} };
const parseCalendar = output => { try {
    const x = JSON.parse(output);
    if (!x || typeof x.status !== 'string')
        return { status: 'loading', events: [] };
    return { ...x, events: Array.isArray(x.events) ? x.events.filter(e => e && typeof e.title === 'string' && Number.isFinite(e.start) && Number.isFinite(e.end)) : [] };
}
catch (e) {
    return { status: 'error', events: [] };
} };
const eventsForDay = (data, now) => data && data.status === 'ok' && data.date === dateKey(now) ? data.events.slice().sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start || a.title.localeCompare(b.title, 'ko')) : [];
const timeLabel = (event, now) => { if (event.allDay)
    return '종일'; const d = new Date(event.start * 1000); if (dateKey(d) !== dateKey(now))
    return '계속'; return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const openToday = () => { if (document.documentElement.getAttribute('data-jiji-layout-edit') === '1')
    return; return (0, uebersicht_1.run)(`/usr/bin/osascript -l JavaScript -e 'var cal=Application("Calendar"); cal.activate(); cal.switchView({to:"day view"}); cal.viewCalendar({at:new Date()});'`).catch(() => (0, uebersicht_1.run)('/usr/bin/open -a Calendar').catch(() => { })); };
const normalize = s => { try {
    const x = JSON.parse(s);
    return Array.isArray(x) ? x.filter(t => t && typeof t.text === 'string').slice(0, 30) : [];
}
catch (e) {
    return [];
} };
exports.initialState = { tasks: [], editing: false, draft: '', page: 0, ready: false, notice: '', busy: false, calendar: { status: 'loading', events: [] }, reminders: { status: 'loading', items: [] } };
const command = dispatch => Promise.all([(0, uebersicht_1.run)(read).then(output => dispatch({ type: 'load', output })).catch(() => dispatch({ type: 'failure' })), (0, uebersicht_1.run)(readCalendar).then(output => dispatch({ type: 'calendar', data: parseCalendar(output) })).catch(() => dispatch({ type: 'calendar', data: { status: 'error', events: [] } })), (0, uebersicht_1.run)(readReminders).then(output => dispatch({ type: 'reminders', data: parseReminders(output) })).catch(() => dispatch({ type: 'reminders', data: { status: 'error', items: [] } }))]);
exports.command = command;
exports.refreshFrequency = 60000;
const updateState = (e, s) => { switch (e.type) {
    case 'reminders': return { ...s, reminders: e.data };
    case 'calendar': return { ...s, calendar: e.data };
    case 'load': return s.busy ? s : { ...s, tasks: normalize(e.output), ready: true };
    case 'editing': return { ...s, editing: !s.editing, draft: '', notice: '' };
    case 'draft': return { ...s, draft: e.text };
    case 'page': return { ...s, page: e.page };
    case 'busy': return { ...s, busy: true, notice: '' };
    case 'saved': return { ...s, tasks: e.tasks, busy: false, editing: false, draft: '', notice: '', page: e.page };
    case 'failure': return { ...s, busy: false, notice: '저장 또는 읽기 실패' };
    default: return s;
} };
exports.updateState = updateState;
const save = (tasks, dispatch, page) => { dispatch({ type: 'busy' }); return (0, uebersicht_1.run)('/bin/mkdir -p ' + dir + ' && /usr/bin/printf %s ' + quote(JSON.stringify(tasks)) + ' > ' + file + '.tmp && /bin/mv ' + file + '.tmp ' + file).then(() => dispatch({ type: 'saved', tasks, page })).catch(() => dispatch({ type: 'failure' })); };
exports.className = `top:196px; font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif; color:#f8f1f7; width:320px; right:110px; text-shadow:0 1px 2px #182b5530; .glass{box-sizing:border-box;position:relative;overflow:hidden;border-radius:21px;border:1px solid rgba(235,244,255,.26);box-shadow:0 8px 24px #11234344,inset 0 1px 1px #ffffff26,inset 0 -1px 1px #ffffff12;} button{font:inherit;cursor:pointer;color:inherit;border:0;} button:focus-visible,input:focus-visible{outline:2px solid #fbc5d1;outline-offset:2px;}
.glass{height:164px;padding:13px 15px;background:linear-gradient(155deg,#526fa2e6 0%,#7b80a9e6 56%,#c28fa8e6 100%);display:grid;grid-template-columns:43% 57%;}.left{position:relative;z-index:1;}.art{position:absolute;left:0;bottom:0;width:148px;height:121px;background:url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNTAgMTQwIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9Im0iPjxzdG9wIHN0b3AtY29sb3I9IiNmZmQwYjAiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNmZjlhOWMiLz48L3JhZGlhbEdyYWRpZW50PjwvZGVmcz48Y2lyY2xlIGN4PSI3MSIgY3k9IjY0IiByPSIzOSIgZmlsbD0idXJsKCNtKSIvPjxnIGZpbGw9IiNmMWE1YWUiIG9wYWNpdHk9Ii44Ij48cGF0aCBkPSJNMCAxMjNRMTMgOTggMzUgMTIwUTU1IDEwMyA3MSAxMjdROTAgMTE1IDEwNSAxNDBIMFoiLz48cGF0aCBkPSJNMCAxMTFRMTMgMTAxIDIzIDExN1E0MSAxMTMgNDggMTQwSDBaIiBmaWxsPSIjZjdiNmIyIi8+PC9nPjxnIGZpbGw9IiMyNDNkNjUiIHN0cm9rZT0iIzI0M2Q2NSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTMyIDkxUTIyIDg1IDEyIDg3TDggOTMgMjAgOTggMzcgOTQgMTIwIDc5IDEyMCA3N1oiLz48cGF0aCBkPSJNNzIgNTlRNjEgNjQgNjAgNzRMNDcgODYgNzkgODIgODQgNzIgNzcgNjVaIi8+PGNpcmNsZSBjeD0iNzYiIGN5PSI1MyIgcj0iOCIvPjxwYXRoIGQ9Ik02NyA1MUw1OCA0NSA2OSA0NCA4MCA0NyA5MSA0MyA4NSA1M1oiLz48cGF0aCBkPSJNNzUgNjdMOTIgNzIgMTAyIDY4IiBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9IjMiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik03MiA4Mkw4NCA5MCA5NCA4N002NiA4Mkw3MSA5MyA4MSA5MiIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSI0IiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48ZWxsaXBzZSBjeD0iMTA4IiBjeT0iNzciIHJ4PSI1IiByeT0iNCIvPjxwYXRoIGQ9Ik0xMDQgNzRMMTA1IDY3IDEwOSA3MiAxMTMgNjcgMTE0IDc1TTExMiA4MFExMjIgODcgMTI1IDc4IiBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9IjIiLz48L2c+PC9zdmc+) bottom left/contain no-repeat;pointer-events:none;}.todaytitle{font-size:20px;font-weight:650;line-height:1.2;}.date{font-size:11px;margin-top:5px;opacity:.85;}.right{position:relative;z-index:1;min-width:0;}.header{display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:600;color:#e4e3f4;padding-bottom:7px;border-bottom:1px solid #ffffff30;}.add{border-radius:50%;background:#e1e5f5;color:#6576a4;width:23px;height:23px;font-size:19px;line-height:19px;}.task{display:flex;gap:6px;align-items:center;height:28px;border-bottom:1px solid #ffffff25;font-size:11px;}.check{padding:0;background:transparent;display:flex;align-items:center;gap:6px;flex:1;min-width:0;text-align:left;}.tick{width:13px;height:13px;box-sizing:border-box;border:1.5px solid #f5e5f0;border-radius:4px;flex:none;display:grid;place-items:center;font-size:10px;}.done .tick{background:#e9d8eb;color:#54648d;}.done .label{text-decoration:line-through;opacity:.6;}.label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.del{font-size:14px;background:transparent;opacity:.65;padding:0 2px;}.empty{font-size:11px;opacity:.8;padding-top:14px;line-height:1.6;}.entry{display:flex;gap:4px;margin-top:9px;}.entry input{min-width:0;width:100%;font:inherit;font-size:11px;background:#ffffff28;border:1px solid #ffffff55;border-radius:6px;color:white;padding:6px;}.entry input::placeholder{color:#fff9;}.entry button{background:#ffffff40;border-radius:6px;font-size:10px;white-space:nowrap;padding:4px;}.footer{display:flex;justify-content:space-between;font-size:9px;margin-top:6px;opacity:.9;}.footer button{background:transparent;padding:0 3px;}.notice{font-size:9px;color:#ffe5c8;}
.event{gap:5px;}.eventlink{display:flex;align-items:center;gap:5px;min-width:0;width:100%;padding:0;background:transparent;text-align:left;height:100%;}.eventlink:hover .label{text-decoration:underline;}.eventtime{font-size:9px;font-weight:650;color:#ffe1b8;white-space:nowrap;flex:none;min-width:27px;}.eventdot{width:4px;height:4px;flex:none;border-radius:50%;background:#ffcf9b;}.event.past{opacity:.65;}.synctext{font-size:9px;color:#ffe4c8;}.header span{white-space:nowrap;}.footer span{white-space:nowrap;}.add{flex:none;}.notice{position:absolute;bottom:0;left:0;background:#485b87;padding:2px 4px;border-radius:4px;}
${layout_jsx_1.layoutCSS}
`;
const layout = (0, layout_jsx_1.makeLayout)('today', '오늘');
const renderCard = (s, dispatch) => {
    const now = new Date(), tasks = s.tasks || [], events = eventsForDay(s.calendar, now), open = tasks.filter(t => !t.done).length;
    const reminders = s.reminders && s.reminders.status === 'ok' && s.reminders.date === dateKey(now) ? s.reminders.items : [];
    const rows = events.map((event, i) => ({ kind: 'event', event, key: 'event-' + i })).concat(reminders.map((r, i) => ({ kind: 'reminder', reminder: r, key: 'reminder-' + i })), tasks.map(t => ({ kind: 'task', task: t, key: 'task-' + t.id })));
    const pages = Math.max(1, Math.ceil(rows.length / 3)), page = Math.min(s.page || 0, pages - 1);
    const status = s.calendar && s.calendar.status;
    const syncOK = status === 'ok' && s.calendar.date === dateKey(now);
    const syncLabel = syncOK ? '캘린더 ↗' : status === 'denied' ? '캘린더 권한 !' : status === 'error' || status === 'unsupported' ? '연동 확인 !' : '동기화 중…';
    const submit = e => { e.preventDefault(); const text = (s.draft || '').trim().slice(0, 90); if (text && !s.busy && s.ready && tasks.length < 30)
        save([...tasks, { id: String(Date.now()), text, done: false }], dispatch, Math.floor((events.length + reminders.length + tasks.length) / 3)); };
    return React.createElement("div", { className: "glass" },
        React.createElement("div", { className: "art" }),
        React.createElement("div", { className: "left" },
            React.createElement("div", { className: "todaytitle" }, "\uC624\uB298"),
            React.createElement("div", { className: "date" },
                now.getMonth() + 1,
                "\uC6D4 ",
                now.getDate(),
                "\uC77C (",
                ['일', '월', '화', '수', '목', '금', '토'][now.getDay()],
                ")")),
        React.createElement("div", { className: "right" },
            React.createElement("div", { className: "header" },
                React.createElement("span", { title: "\uCE98\uB9B0\uB354 \uC77C\uC815\uACFC \uC9C1\uC811 \uB4F1\uB85D\uD55C \uBBF8\uC644\uB8CC \uD560 \uC77C" },
                    "\uC77C\uC815 ",
                    events.length,
                    " \u00B7 \uD560 \uC77C ",
                    open + reminders.length),
                React.createElement("button", { className: "add", title: "\uD560 \uC77C \uCD94\uAC00", disabled: !s.ready, onClick: () => dispatch({ type: 'editing' }) }, s.editing ? '−' : '+')),
            s.editing ? React.createElement("form", { className: "entry", onSubmit: submit },
                React.createElement("input", { placeholder: "\uD560 \uC77C \uC785\uB825", value: s.draft, onChange: e => dispatch({ type: 'draft', text: e.target.value }), maxLength: "90" }),
                React.createElement("button", { type: "submit", disabled: s.busy || !s.ready || tasks.length >= 30 }, "\uCD94\uAC00")) : rows.length ? rows.slice(page * 3, page * 3 + 3).map(row => {
                if (row.kind === 'event') {
                    const e = row.event, time = timeLabel(e, now);
                    return React.createElement("div", { key: row.key, className: 'task event ' + (!e.allDay && e.end * 1000 <= now.getTime() ? 'past' : '') },
                        React.createElement("button", { type: "button", className: "eventlink", title: time + ' · ' + e.title + ' · 캘린더 열기', onClick: openToday },
                            React.createElement("span", { className: "eventdot" }),
                            React.createElement("span", { className: "eventtime" }, time),
                            React.createElement("span", { className: "label" }, e.title)));
                }
                if (row.kind === 'reminder') {
                    const r = row.reminder, due = new Date(r.due * 1000), label = dateKey(due) < dateKey(now) ? '지연' : r.allDay ? '오늘' : String(due.getHours()).padStart(2, '0') + ':' + String(due.getMinutes()).padStart(2, '0');
                    return React.createElement("div", { key: row.key, className: "task" },
                        React.createElement("button", { type: "button", className: "eventlink", title: r.title + ' · ' + (r.list || '미리 알림') + ' · 앱에서 완료', onClick: () => (0, uebersicht_1.run)('/usr/bin/open -a Reminders').catch(() => { }) },
                            React.createElement("span", { className: "tick", style: { borderColor: '#c0e1ee' } }),
                            React.createElement("span", { className: "eventtime", style: { color: '#c0e1ee' } }, label),
                            React.createElement("span", { className: "label" }, r.title)));
                }
                const t = row.task;
                return React.createElement("div", { key: row.key, className: 'task ' + (t.done ? 'done' : '') },
                    React.createElement("button", { className: "check", disabled: s.busy || !s.ready, onClick: () => save(tasks.map(x => x.id === t.id ? { ...x, done: !x.done } : x), dispatch, page) },
                        React.createElement("span", { className: "tick" }, t.done ? '✓' : ''),
                        React.createElement("span", { className: "label", title: t.text }, t.text)),
                    React.createElement("button", { className: "del", title: "\uD560 \uC77C \uC0AD\uC81C", disabled: s.busy || !s.ready, onClick: () => save(tasks.filter(x => x.id !== t.id), dispatch, page) }, "\u00D7"));
            }) : React.createElement("div", { className: "empty" },
                syncOK ? '오늘 예정된 일정이 없어요.' : '캘린더 일정을 불러오는 중…',
                React.createElement("br", null),
                "+ \uBC84\uD2BC\uC73C\uB85C \uD560 \uC77C\uC744 \uCD94\uAC00\uD574\uC694."),
            React.createElement("div", { className: "footer" },
                React.createElement("span", null,
                    React.createElement("button", { className: syncOK ? '' : 'synctext', title: syncOK ? '오늘 캘린더 열기' : '캘린더 접근 권한 및 연동 상태 확인', onClick: openToday }, syncLabel),
                    React.createElement("button", { title: "\uBBF8\uB9AC \uC54C\uB9BC \uC5F4\uAE30", onClick: () => (0, uebersicht_1.run)('/usr/bin/open -a Reminders') }, s.reminders && s.reminders.status === 'denied' ? '알림 권한 !' : s.reminders && s.reminders.status === 'error' ? '알림 오류 !' : '미리 알림 ↗')),
                pages > 1 && !s.editing ? React.createElement("span", null,
                    React.createElement("button", { title: "\uC774\uC804", disabled: page === 0, onClick: () => dispatch({ type: 'page', page: Math.max(0, page - 1) }) }, "\u2039"),
                    page + 1,
                    "/",
                    pages,
                    React.createElement("button", { title: "\uB2E4\uC74C", disabled: page === pages - 1, onClick: () => dispatch({ type: 'page', page: Math.min(pages - 1, page + 1) }) }, "\u203A")) : null),
            s.notice ? React.createElement("div", { className: "notice" }, s.notice) : null));
};
const render = (state, dispatch) => React.createElement(layout_jsx_1.Movable, { layout: layout }, renderCard(state, dispatch));
exports.render = render;

},
"03-weather.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = exports.className = exports.updateState = exports.command = exports.refreshFrequency = exports.initialState = void 0;
const performance_js_1 = require("./lib/performance.js");
const preferences_js_1 = require("./lib/preferences.js");
const companion_data_js_1 = require("./lib/companion-data.js");
const layout_jsx_1 = require("./lib/layout.jsx");
const uebersicht_1 = require("uebersicht");
// Coordinates are city centers; custom locations use Open-Meteo geocoding.
const presets = [
    { name: '진주시', latitude: 35.18, longitude: 128.11, admin: '경상남도' },
    { name: '창원시', latitude: 35.228, longitude: 128.681, admin: '경상남도' },
    { name: '사천시', latitude: 35.003, longitude: 128.064, admin: '경상남도' },
    { name: '서울특별시', latitude: 37.5665, longitude: 126.978, admin: '대한민국' },
    { name: '부산광역시', latitude: 35.1796, longitude: 129.0756, admin: '대한민국' },
    { name: '제주시', latitude: 33.4996, longitude: 126.5312, admin: '제주특별자치도' }
];
const fallback = presets[0];
const dir = '"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const file = dir + '/weather-location.json';
const quote = s => "'" + String(s).replace(/'/g, "'\"'\"'") + "'";
const parse = s => { try {
    return JSON.parse(s);
}
catch (e) {
    return null;
} };
const valid = p => p && typeof p.name === 'string' && p.name.trim() && p.name.length <= 150 && typeof p.latitude === 'number' && Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 && typeof p.longitude === 'number' && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180;
const same = (a, b) => a && b && a.latitude === b.latitude && a.longitude === b.longitude;
const forecast = p => 'https://api.open-meteo.com/v1/forecast?latitude=' + p.latitude + '&longitude=' + p.longitude + '&current=temperature_2m,weather_code,is_day,apparent_temperature&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=2';
const curl = url => (0, uebersicht_1.run)('/usr/bin/curl -fsSL --max-time 15 ' + quote(url));
let selected = null, generation = 0, changing = false, searchGeneration = 0, lastAt = 0, busy = false;
exports.initialState = { location: fallback, data: null, picker: false, results: null, searching: false, saving: false, loading: true, notice: '', error: '' };
exports.refreshFrequency = 60000;
const refresh = async (dispatch, p) => {
    const id = ++generation;
    try {
        const data = parse(await (0, uebersicht_1.run)(performance_js_1.helper + ' weather ' + (0, performance_js_1.quoteArg)(p.latitude) + ' ' + (0, performance_js_1.quoteArg)(p.longitude) + ' ' + ((0, performance_js_1.economy)() ? 1800 : 900)));
        if (!data || !data.current || !data.hourly || !data.daily || !Array.isArray(data.hourly.time))
            throw Error('invalid forecast');
        if (id === generation) {
            lastAt = Date.now();
            (0, companion_data_js_1.publishSignal)('weather', { code: data.current.weather_code, at: Date.now() });
            dispatch({ type: 'forecast', location: p, data });
        }
    }
    catch (e) {
        if (id === generation)
            dispatch({ type: 'forecastError', location: p });
    }
};
const command = async (dispatch) => {
    if (changing || busy || !(0, preferences_js_1.readPreferences)().widgets.weather.visible)
        return;
    if (selected && Date.now() - lastAt < ((0, performance_js_1.economy)() ? 1800000 : 900000))
        return;
    busy = true;
    try {
        if (!selected) {
            const id = generation;
            let p = null;
            try {
                p = parse(await (0, uebersicht_1.run)('/bin/cat ' + file + ' 2>/dev/null || /bin/echo null'));
            }
            catch (e) { }
            if (id !== generation || changing)
                return;
            selected = valid(p) ? p : fallback;
            dispatch({ type: 'location', location: selected });
        }
        if (!changing)
            await refresh(dispatch, selected);
    }
    finally {
        busy = false;
    }
};
exports.command = command;
const updateState = (e, s) => {
    switch (e.type) {
        case 'toggle': return { ...s, picker: !s.picker, results: null, notice: '', searching: false };
        case 'back': return { ...s, results: null, notice: '', searching: false };
        case 'searching': return { ...s, searching: true, results: null, notice: '' };
        case 'results': return { ...s, searching: false, results: e.results, notice: e.results.length ? '' : '검색 결과가 없어요. 다른 이름으로 검색해 주세요.' };
        case 'notice': return { ...s, searching: false, saving: false, notice: e.notice };
        case 'saving': return { ...s, saving: true, notice: '' };
        case 'location': return { ...s, location: e.location, data: same(s.location, e.location) ? s.data : null, loading: true, error: '' };
        case 'selected': return { ...s, location: e.location, data: null, picker: false, results: null, saving: false, searching: false, loading: true, notice: '', error: '' };
        case 'forecast': return { ...s, location: e.location, data: e.data, loading: false, error: '' };
        case 'forecastError': return { ...s, location: e.location, loading: false, error: '날씨 연결 실패' };
        default: return s;
    }
};
exports.updateState = updateState;
const choose = async (p, dispatch) => {
    if (changing || !valid(p))
        return;
    changing = true;
    ++generation;
    ++searchGeneration;
    dispatch({ type: 'saving' });
    try {
        const clean = { name: p.name, latitude: p.latitude, longitude: p.longitude, admin: p.admin || '' };
        await (0, uebersicht_1.run)('/bin/mkdir -p ' + dir + ' && /usr/bin/printf %s ' + quote(JSON.stringify(clean)) + ' > ' + file + '.tmp && /bin/mv ' + file + '.tmp ' + file);
        selected = clean;
        changing = false;
        (0, companion_data_js_1.publishSignal)('weather', null);
        dispatch({ type: 'selected', location: clean });
        await refresh(dispatch, clean);
    }
    catch (e) {
        changing = false;
        dispatch({ type: 'notice', notice: '지역 저장 실패. 다시 시도해 주세요.' });
        if (selected)
            await refresh(dispatch, selected);
    }
};
const searchDialog = async (dispatch) => {
    const id = ++searchGeneration;
    dispatch({ type: 'searching' });
    let q;
    try {
        // Native dialog avoids keyboard-focus issues in desktop widgets.
        const script = 'text returned of (display dialog "날씨를 확인할 도시 이름을 입력하세요. (예: 대전, Tokyo)" default answer "" buttons {"취소", "검색"} default button "검색" cancel button "취소" with title "Jiji · 날씨 지역")';
        q = (await (0, uebersicht_1.run)('/usr/bin/osascript -e ' + quote(script))).trim().slice(0, 100);
    }
    catch (e) {
        if (id === searchGeneration)
            dispatch({ type: 'notice', notice: '' });
        return;
    }
    if (id !== searchGeneration)
        return;
    if (q.length < 2) {
        dispatch({ type: 'notice', notice: '도시 이름을 두 글자 이상 입력해 주세요.' });
        return;
    }
    try {
        const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=10&language=ko&format=json';
        const obj = parse(await curl(url));
        if (!obj || obj.error)
            throw Error('invalid search');
        const results = (Array.isArray(obj.results) ? obj.results : []).filter(valid).map(p => ({ name: p.name, latitude: p.latitude, longitude: p.longitude, admin: [p.admin1, p.country].filter(Boolean).join(' · ') }));
        if (id === searchGeneration)
            dispatch({ type: 'results', results });
    }
    catch (e) {
        if (id === searchGeneration)
            dispatch({ type: 'notice', notice: '검색 연결 실패. 다시 시도해 주세요.' });
    }
};
exports.className = `top:372px; font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif; color:#f8f1f7; width:320px; right:110px; text-shadow:0 1px 2px #182b5530; .glass{box-sizing:border-box;position:relative;overflow:hidden;border-radius:21px;border:1px solid rgba(235,244,255,.26);box-shadow:0 8px 24px #11234344,inset 0 1px 1px #ffffff26,inset 0 -1px 1px #ffffff12;} button{font:inherit;cursor:pointer;color:inherit;border:0;} button:focus-visible,input:focus-visible{outline:2px solid #fbc5d1;outline-offset:2px;}
.glass{height:176px;padding:13px 15px;background:linear-gradient(155deg,#41699edb 0%,#6779a5e6 52%,#bd8ca9e8 100%);}.town{position:absolute;right:0;bottom:0;width:135px;height:61px;background:url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMjAgOTAiPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iaCIgeDI9IjAiIHkyPSIxIj48c3RvcCBzdG9wLWNvbG9yPSIjMjUzZTcwIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTgyZDUyIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHBhdGggZD0iTTAgOTBWNzhMMTMgNzAgMjMgNzUgMzYgNTggNDkgNzAgNjEgNjIgNzEgNzMgODYgNjUgMTAxIDczIDExMiA2MiAxMzAgNzIgMTQ1IDU3IDE1OCA3MCAxNzMgNjQgMTg1IDcxIDE5OSA1MSAyMTUgNjQgMjI2IDUwIDI0MCA2MSAyNTEgNDggMjY4IDU2IDI4MCAzOCAyOTQgNTQgMzA5IDQwIDMyMCA0NlY5MFoiIGZpbGw9IiMzOTRkODAiIG9wYWNpdHk9Ii42NSIvPjxwYXRoIGQ9Ik0wIDkwVjg2SDE0Vjc2TDI1IDY4IDM2IDc2VjkwSDQ4VjgwTDU4IDcxIDcyIDgwVjkwSDg4Vjc5TDEwMSA2NyAxMTQgNzlWOTBIMTI4Vjc4TDE0MyA2OCAxNTggNzhWOTBIMTc0VjcyTDE4OSA2MCAyMDUgNzJWOTBIMjE2VjY0TDIzMCA1MiAyNDQgNjRWOTBIMjUyVjQxSDI1OFYzMUwyNjYgMTAgMjc0IDMxVjQxSDI4MFY5MEgyODdWNjVMMzAzIDQ5IDMyMCA2NVY5MFoiIGZpbGw9IiMxYzMxNTgiLz48ZyBmaWxsPSIjZjdiZjg3IiBvcGFjaXR5PSIuOSI+PHJlY3QgeD0iMjQiIHk9Ijc5IiB3aWR0aD0iMyIgaGVpZ2h0PSI1Ii8+PHJlY3QgeD0iMTAxIiB5PSI4MSIgd2lkdGg9IjQiIGhlaWdodD0iNSIvPjxyZWN0IHg9IjE0MSIgeT0iODAiIHdpZHRoPSI0IiBoZWlnaHQ9IjUiLz48cmVjdCB4PSIxODYiIHk9Ijc0IiB3aWR0aD0iNSIgaGVpZ2h0PSI3Ii8+PHJlY3QgeD0iMjI4IiB5PSI2OSIgd2lkdGg9IjUiIGhlaWdodD0iOCIvPjxyZWN0IHg9IjI2MyIgeT0iNDgiIHdpZHRoPSI2IiBoZWlnaHQ9IjkiLz48Y2lyY2xlIGN4PSIyNjYiIGN5PSIzNyIgcj0iMyIvPjxyZWN0IHg9IjMwMCIgeT0iNzAiIHdpZHRoPSI1IiBoZWlnaHQ9IjgiLz48L2c+PC9zdmc+) right bottom/auto 100% no-repeat;pointer-events:none;}.main{display:flex;justify-content:space-between;position:relative;z-index:1;}.loc{font-size:13px;font-weight:600;}.temp{font-size:39px;font-weight:300;line-height:46px;letter-spacing:-2px;}.right{text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:11px;}.range{font-size:10px;opacity:.85;}.hours{position:relative;z-index:1;display:grid;grid-template-columns:repeat(6,1fr);margin-top:8px;padding-top:9px;border-top:1px solid #ffffff35;text-align:center;}.hour{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10px;font-weight:500;}.hour span:first-child{opacity:.8;}.source{position:absolute;bottom:3px;left:15px;font-size:7px;opacity:.7;}.err{font-size:12px;margin-top:20px;line-height:1.7;}
.loc{background:transparent;padding:0;display:flex;align-items:center;gap:5px;max-width:182px;text-align:left;}.locname{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.loc:hover{color:#fff;}.chev{font-size:10px;opacity:.8;}.picker{position:relative;z-index:2;}.pickerhead{display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:650;margin-bottom:8px;}.close{background:#ffffff25;border-radius:50%;width:22px;height:22px;font-size:15px;line-height:20px;}.cities{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;}.city{min-width:0;background:#ffffff20;border:1px solid #ffffff20;border-radius:8px;padding:5px 3px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.city.active{background:#b9d4f65c;border-color:#c7ddff88;}.city:hover,.searchbtn:hover,.result:hover{background:#ffffff40;}.searchbtn{width:100%;margin-top:6px;background:#ffffff26;border:1px solid #ffffff25;border-radius:8px;padding:5px;font-size:11px;}.hint{font-size:9px;opacity:.9;margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.results{max-height:98px;overflow:auto;}.result{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;text-align:left;padding:5px 7px;background:#ffffff1a;border-bottom:1px solid #ffffff20;font-size:11px;}.result small{font-size:9px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.result strong{white-space:nowrap;}.back{background:transparent;font-size:10px;padding:0;margin-top:5px;}button:disabled{opacity:.6;cursor:default;}
${layout_jsx_1.layoutCSS}
`;
const condition = c => c === 0 ? '맑음' : c === 1 ? '대체로 맑음' : c === 2 ? '부분 흐림' : c === 3 ? '흐림' : c <= 48 ? '안개' : c <= 67 ? '비' : c <= 77 ? '눈' : c <= 82 ? '소나기' : c <= 86 ? '눈' : '뇌우';
const Icon = ({ code, size = 20, day = true }) => { const sun = code === 0; const rain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95; const snow = (code >= 71 && code <= 77) || (code >= 85 && code <= 86); return React.createElement("svg", { viewBox: "0 0 32 32", width: size, height: size, "aria-hidden": "true" }, sun ? (day ? React.createElement("g", { fill: "#ffe2a3", stroke: "#ffe2a3", strokeWidth: "1.6", strokeLinecap: "round" },
    React.createElement("circle", { cx: "16", cy: "16", r: "7" }),
    Array.from({ length: 8 }, (_, i) => React.createElement("line", { key: i, x1: "16", y1: "2", x2: "16", y2: "5", transform: 'rotate(' + i * 45 + ' 16 16)' }))) : React.createElement("path", { d: "M23 25A12 12 0 1 1 15 4a10 10 0 0 0 8 21", fill: "#ffe2a3" })) : React.createElement("g", null,
    React.createElement("path", { d: "M8 22a6 6 0 0 1 0-12 9 9 0 0 1 17 2 5 5 0 0 1 0 10Z", fill: "#f4edf4", opacity: ".92" }),
    rain ? React.createElement("g", { stroke: "#c7e3ff", strokeWidth: "2", strokeLinecap: "round" },
        React.createElement("path", { d: "m9 25-2 4m10-4-2 4m10-4-2 4" })) : snow ? React.createElement("g", { fill: "#fff" },
        React.createElement("circle", { cx: "9", cy: "27", r: "1.7" }),
        React.createElement("circle", { cx: "17", cy: "29", r: "1.7" }),
        React.createElement("circle", { cx: "25", cy: "26", r: "1.7" })) : null)); };
const Picker = ({ s, dispatch }) => React.createElement("div", { className: "picker" },
    React.createElement("div", { className: "pickerhead" },
        React.createElement("span", null, "\uB0A0\uC528 \uC9C0\uC5ED \uBCC0\uACBD"),
        React.createElement("button", { className: "close", disabled: s.saving, title: "\uB2EB\uAE30", onClick: () => { ++searchGeneration; dispatch({ type: 'toggle' }); } }, "\u00D7")),
    s.results && s.results.length ? React.createElement("div", null,
        React.createElement("div", { className: "results" }, s.results.map((p, i) => React.createElement("button", { className: "result", disabled: s.saving, key: i, onClick: () => choose(p, dispatch) },
            React.createElement("strong", null, p.name),
            React.createElement("small", null, p.admin)))),
        React.createElement("button", { className: "back", disabled: s.saving, onClick: () => dispatch({ type: 'back' }) }, "\u2039 \uC9C0\uC5ED \uBAA9\uB85D")) : React.createElement("div", null,
        React.createElement("div", { className: "cities" }, presets.map((p, i) => React.createElement("button", { key: i, className: 'city' + (same(p, s.location) ? ' active' : ''), disabled: s.saving || s.searching, onClick: () => choose(p, dispatch) }, ['진주', '창원', '사천', '서울', '부산', '제주'][i]))),
        React.createElement("button", { className: "searchbtn", disabled: s.searching || s.saving, onClick: () => searchDialog(dispatch) }, s.searching ? '검색 중…' : '⌕ 다른 도시 검색')),
    React.createElement("div", { className: "hint" }, s.saving ? '지역 저장 중…' : s.notice || '선택한 지역은 자동 저장돼요.'));
const layout = (0, layout_jsx_1.makeLayout)('weather', '날씨');
const renderCard = (s, dispatch) => {
    const data = s.data;
    const locationButton = React.createElement("button", { className: "loc", title: "\uB0A0\uC528 \uC9C0\uC5ED \uBCC0\uACBD", "aria-label": "\uB0A0\uC528 \uC9C0\uC5ED \uBCC0\uACBD", onClick: () => dispatch({ type: 'toggle' }) },
        React.createElement("span", { className: "locname" }, s.location.name),
        React.createElement("span", { className: "chev" }, "\u2304"));
    if (s.picker)
        return React.createElement("div", { className: "glass" },
            React.createElement("div", { className: "town" }),
            React.createElement(Picker, { s: s, dispatch: dispatch }));
    if (!data || !data.current)
        return React.createElement("div", { className: "glass" },
            React.createElement("div", { className: "town" }),
            locationButton,
            React.createElement("div", { className: "err" },
                s.error || '날씨 불러오는 중…',
                React.createElement("br", null),
                s.error ? '인터넷 연결을 확인해 주세요.' : '선택한 지역의 날씨를 가져오고 있어요.'),
            s.error ? React.createElement("button", { className: "back", onClick: () => refresh(dispatch, selected || s.location) }, "\uB2E4\uC2DC \uBD88\uB7EC\uC624\uAE30 \u21BB") : null);
    const c = data.current, h = data.hourly, d = data.daily;
    const start = h.time.findIndex(t => t.slice(0, 13) === c.time.slice(0, 13));
    const indices = Array.from({ length: 6 }, (_, i) => Math.max(0, start) + i).filter(i => i < h.time.length);
    const fmt = x => Number.isFinite(x) ? Math.round(x) + '°' : '—';
    return React.createElement("div", { className: "glass" },
        React.createElement("div", { className: "town" }),
        React.createElement("div", { className: "main" },
            React.createElement("div", null,
                locationButton,
                React.createElement("div", { className: "temp" }, fmt(c.temperature_2m))),
            React.createElement("div", { className: "right" },
                React.createElement(Icon, { code: c.weather_code, day: c.is_day === 1, size: 27 }),
                React.createElement("span", null, condition(c.weather_code)),
                React.createElement("span", { className: "range" },
                    "\uCD5C\uACE0 ",
                    fmt(d.temperature_2m_max[0]),
                    " / \uCD5C\uC800 ",
                    fmt(d.temperature_2m_min[0])))),
        React.createElement("div", { className: "hours" }, indices.map((i, j) => React.createElement("div", { key: i, className: "hour" },
            React.createElement("span", null, j === 0 && start >= 0 ? '지금' : Number(h.time[i].slice(11, 13)) + '시'),
            React.createElement(Icon, { code: j === 0 && start >= 0 ? c.weather_code : h.weather_code[i], day: j === 0 && start >= 0 ? c.is_day === 1 : h.is_day ? h.is_day[i] === 1 : Number(h.time[i].slice(11, 13)) >= 6 && Number(h.time[i].slice(11, 13)) < 18 }),
            React.createElement("span", null, fmt(j === 0 && start >= 0 ? c.temperature_2m : h.temperature_2m[i]))))),
        React.createElement("div", { className: "source" }, s.error ? '갱신 실패 · 이전 데이터' : ((0, performance_js_1.economy)() ? 'Open-Meteo · 30분 갱신' : 'Open-Meteo · 15분 갱신')));
};
const render = (state, dispatch) => React.createElement(layout_jsx_1.Movable, { layout: layout }, renderCard(state, dispatch));
exports.render = render;

},
"04-shortcuts.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = exports.className = exports.updateState = exports.initialState = exports.refreshFrequency = exports.command = void 0;
const layout_jsx_1 = require("./lib/layout.jsx");
const uebersicht_1 = require("uebersicht");
const preferences_js_1 = require("./lib/preferences.js");
const command = dispatch => dispatch({ type: 'snapshot', links: (0, preferences_js_1.readPreferences)().links, day: new Date().getDate() });
exports.command = command;
exports.refreshFrequency = 1000;
exports.initialState = { links: null, day: new Date().getDate(), error: '' };
const updateState = (e, s) => e.type === 'snapshot' ? { ...s, links: e.links, day: e.day } : e.type === 'error' ? { ...s, error: e.message } : s;
exports.updateState = updateState;
exports.className = `top:560px; font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif; color:#f8f1f7; width:320px; right:110px; text-shadow:0 1px 2px #182b5530; .glass{box-sizing:border-box;position:relative;overflow:hidden;border-radius:21px;border:1px solid rgba(235,244,255,.26);box-shadow:0 8px 24px #11234344,inset 0 1px 1px #ffffff26,inset 0 -1px 1px #ffffff12;} button{font:inherit;cursor:pointer;color:inherit;border:0;} button:focus-visible,input:focus-visible{outline:2px solid #fbc5d1;outline-offset:2px;}
.glass{height:133px;padding:13px 15px;background:linear-gradient(145deg,#e7aebcd9,#c98e9fd9);}.title{font-size:13px;font-weight:650;margin-bottom:12px;}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;}button{height:75px;border-radius:13px;background:linear-gradient(145deg,#f5ccd3e0,#e8b7c2d9);box-shadow:inset 0 1px 0 #ffffff50,0 3px 6px #965b7320;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;color:#5f3e4b;font-size:10px;font-weight:600;text-shadow:none;transition:background .2s,transform .2s;}button:hover{background:#f8d8df;transform:translateY(-1px);}button:active{transform:translateY(1px);}.icon{width:33px;height:33px;filter:drop-shadow(0 3px 2px #81576f35);}
${layout_jsx_1.layoutCSS}
`;
const Icon = ({ kind, day }) => React.createElement("svg", { viewBox: "0 0 40 40", className: "icon" }, kind === 'web' ? React.createElement("g", null,
    React.createElement("rect", { x: "4", y: "4", width: "32", height: "33", rx: "8", fill: "#edf3ff" }),
    React.createElement("circle", { cx: "20", cy: "20", r: "11", stroke: "#698bc6", strokeWidth: "1.7", fill: "none" }),
    React.createElement("ellipse", { cx: "20", cy: "20", rx: "5", ry: "11", stroke: "#698bc6", strokeWidth: "1.4", fill: "none" }),
    React.createElement("path", { d: "M9 20h22M12 14h16M12 26h16", stroke: "#698bc6", strokeWidth: "1.2" })) : kind === 'app' ? React.createElement("g", null,
    React.createElement("rect", { x: "4", y: "4", width: "32", height: "33", rx: "8", fill: "#f1e8f7" }),
    React.createElement("g", { fill: "#9b86be" },
        React.createElement("rect", { x: "11", y: "11", width: "7", height: "7", rx: "2" }),
        React.createElement("rect", { x: "22", y: "11", width: "7", height: "7", rx: "2" }),
        React.createElement("rect", { x: "11", y: "22", width: "7", height: "7", rx: "2" }),
        React.createElement("rect", { x: "22", y: "22", width: "7", height: "7", rx: "2" }))) : kind === 'calendar' ? React.createElement("g", null,
    React.createElement("rect", { x: "4", y: "4", width: "32", height: "33", rx: "7", fill: "#fff9ee" }),
    React.createElement("path", { d: "M4 13V10a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v3Z", fill: "#e46c69" }),
    React.createElement("text", { x: "20", y: "11", fontSize: "5", textAnchor: "middle", fill: "white" }, "TODAY"),
    React.createElement("text", { x: "20", y: "29", fontSize: "18", textAnchor: "middle", fill: "#403942", fontWeight: "600" }, day)) : kind === 'notes' ? React.createElement("g", null,
    React.createElement("rect", { x: "5", y: "4", width: "30", height: "33", rx: "6", fill: "#fff8e9" }),
    React.createElement("path", { d: "M5 12V10a6 6 0 0 1 6-6h18a6 6 0 0 1 6 6v2Z", fill: "#eec46b" }),
    React.createElement("path", { d: "M11 18h18M11 23h18M11 28h14", stroke: "#d6c6b7", strokeWidth: "1.3" })) : kind === 'reminders' ? React.createElement("g", null,
    React.createElement("rect", { x: "4", y: "4", width: "32", height: "33", rx: "8", fill: "#fff9f2" }),
    React.createElement("path", { d: "m12 20 6 6 11-13", fill: "none", stroke: "#5b9bef", strokeWidth: "4", strokeLinecap: "round", strokeLinejoin: "round" })) : React.createElement("g", null,
    React.createElement("path", { d: "M3 10a4 4 0 0 1 4-4h11l4 4h11a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z", fill: "#6fb5e6" }),
    React.createElement("rect", { x: "3", y: "13", width: "34", height: "22", rx: "4", fill: "#91d3f4" }),
    React.createElement("path", { d: "M7 14h26", stroke: "#d3efff", strokeWidth: "1.5" })));
const kindFor = x => x.type === 'folder' ? 'folder' : x.type === 'url' ? 'web' : x.target === 'Calendar' ? 'calendar' : x.target === 'Notes' ? 'notes' : x.target === 'Reminders' ? 'reminders' : 'app';
const launch = (x, dispatch) => { try {
    (0, uebersicht_1.run)((0, preferences_js_1.linkCommand)(x)).then(() => dispatch({ type: 'error', message: '' })).catch(() => dispatch({ type: 'error', message: '열기 실패 · 설정을 확인하세요.' }));
}
catch (e) {
    dispatch({ type: 'error', message: e.message });
} };
const layout = (0, layout_jsx_1.makeLayout)('shortcuts', '바로가기');
const renderCard = (state, dispatch) => React.createElement("div", { className: "glass" },
    React.createElement("div", { className: "title jiji-shortcut-title" },
        React.createElement("span", { title: state.error || '바로가기' }, state.error ? '열기 실패 · 설정 확인' : '▱　바로가기'),
        React.createElement("button", { type: "button", className: "jiji-edit-trigger", title: "\uC704\uC82F \uC704\uCE58 \uD3B8\uC9D1", onClick: () => (0, layout_jsx_1.setEditMode)(true) }, "\u2922 \uBC30\uCE58 \uD3B8\uC9D1")),
    React.createElement("div", { className: "grid" }, (state.links || (0, preferences_js_1.readPreferences)().links).map((x, i) => React.createElement("button", { key: i, title: x.label, onClick: () => launch(x, dispatch) },
        React.createElement(Icon, { kind: kindFor(x), day: state.day }),
        React.createElement("span", { style: { maxWidth: '100%', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' } }, x.label)))));
const render = (state, dispatch) => React.createElement(layout_jsx_1.Movable, { layout: layout }, renderCard(state, dispatch));
exports.render = render;

},
"05-next.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = exports.className = exports.countdown = exports.nextEvent = exports.updateState = exports.refreshFrequency = exports.command = exports.initialState = void 0;
const layout_jsx_1 = require("./lib/layout.jsx");
const uebersicht_1 = require("uebersicht");
const dir = '"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const openDate = event => { if (document.documentElement.getAttribute('data-jiji-layout-edit') === '1')
    return; const d = new Date(event.start * 1000); const script = `var cal=Application("Calendar"); cal.activate(); cal.switchView({to:"day view"}); cal.viewCalendar({at:new Date(${d.getFullYear()},${d.getMonth()},${d.getDate()},12,0,0)});`; return (0, uebersicht_1.run)("/usr/bin/osascript -l JavaScript -e '" + script + "'").catch(() => (0, uebersicht_1.run)('/usr/bin/open -a Calendar').catch(() => { })); };
exports.initialState = { now: Date.now(), data: { status: 'loading', events: [] } };
let lastRead = 0;
const command = dispatch => { const now = Date.now(); dispatch({ type: 'tick', now }); if (now - lastRead >= 10000) {
    lastRead = now;
    (0, uebersicht_1.run)('/bin/cat ' + dir + '/calendar-next.json 2>/dev/null || /bin/echo "{}"').then(raw => { try {
        const d = JSON.parse(raw);
        dispatch({ type: 'data', data: { ...d, events: Array.isArray(d.events) ? d.events.filter(e => e && typeof e.title === 'string' && Number.isFinite(e.start)) : [] } });
    }
    catch (e) {
        dispatch({ type: 'data', data: { status: 'error', events: [] } });
    } }).catch(() => { });
} };
exports.command = command;
exports.refreshFrequency = 1000;
const updateState = (e, s) => e.type === 'tick' ? { ...s, now: e.now } : e.type === 'data' ? { ...s, data: e.data } : s;
exports.updateState = updateState;
const nextEvent = (events, now) => events.filter(e => e.start * 1000 > now).sort((a, b) => a.start - b.start)[0];
exports.nextEvent = nextEvent;
const countdown = (start, now) => { const n = Math.max(0, Math.ceil((start * 1000 - now) / 1000)); const pad = x => String(x).padStart(2, '0'); return n >= 86400 ? `${Math.floor(n / 86400)}일 ${pad(Math.floor(n % 86400 / 3600))}시간` : `${pad(Math.floor(n / 3600))}:${pad(Math.floor(n % 3600 / 60))}:${pad(n % 60)}`; };
exports.countdown = countdown;
exports.className = `top:40px;left:32px;width:155px;color:#fff5f3;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif; .glass{box-sizing:border-box;height:155px;position:relative;overflow:hidden;border:1px solid #eaf0ff44;border-radius:21px;padding:13px;background:linear-gradient(155deg,#31558bdc,#6e70a4e5 65%,#a98ba8dc);box-shadow:0 8px 24px #11234344,inset 0 1px 1px #ffffff30;} .title{font-size:11px;font-weight:650;color:#eee8f5;} .count{font-size:24px;letter-spacing:-1px;font-variant-numeric:tabular-nums;font-weight:650;margin-top:17px;color:#fff1d9;white-space:nowrap;} .event{display:block;width:100%;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:0;background:none;padding:0;margin:8px 0 0;color:inherit;font:inherit;font-size:11px;cursor:pointer;} .event:hover{text-decoration:underline;} .time{font-size:10px;color:#f0dae5;margin-top:5px;} .foot{position:absolute;bottom:11px;font-size:9px;color:#e5d9ed;}.stars{position:absolute;right:12px;top:9px;color:#ffe7b7;font-size:14px;pointer-events:none;} ${layout_jsx_1.layoutCSS}`;
const layout = (0, layout_jsx_1.makeLayout)('next', '다음 일정');
const render = (s) => React.createElement(layout_jsx_1.Movable, { layout: layout },
    React.createElement("div", { className: "glass" },
        React.createElement("div", { className: "title" }, "\uB2E4\uC74C \uBC30\uB2EC\uAE4C\uC9C0"),
        React.createElement("span", { className: "stars" }, "\u2727"),
        (() => { const event = (0, exports.nextEvent)(s.data.events || [], s.now); if (s.data.status !== 'ok')
            return React.createElement("div", { className: "time", style: { marginTop: 30 } }, s.data.status === 'denied' ? '캘린더 권한 확인' : '일정 동기화 중…'); if (!event)
            return React.createElement("div", { className: "time", style: { marginTop: 30 } }, "\uC608\uC815\uB41C \uC2DC\uAC04 \uC77C\uC815 \uC5C6\uC74C"); const d = new Date(event.start * 1000); return React.createElement("div", null,
            React.createElement("div", { className: "count" }, (0, exports.countdown)(event.start, s.now)),
            React.createElement("button", { className: "event", title: event.title, onClick: () => openDate(event) }, event.title),
            React.createElement("div", { className: "time" },
                d.getMonth() + 1,
                "/",
                d.getDate(),
                " \u00B7 ",
                String(d.getHours()).padStart(2, '0'),
                ":",
                String(d.getMinutes()).padStart(2, '0'))); })(),
        React.createElement("div", { className: "foot" }, "\uCE98\uB9B0\uB354 \u00B7 60\uC77C \uC774\uB0B4")));
exports.render = render;

},
"06-dday.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = exports.className = exports.updateState = exports.refreshFrequency = exports.command = exports.initialState = exports.dday = exports.dayNumber = void 0;
const layout_jsx_1 = require("./lib/layout.jsx");
const uebersicht_1 = require("uebersicht");
const dir = '"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const file = dir + '/dday.json';
const quote = s => "'" + String(s).replace(/'/g, "'\"'\"'") + "'";
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayNumber = s => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || ''))
    return NaN; const [y, m, d] = s.split('-').map(Number); const n = Date.UTC(y, m - 1, d); const t = new Date(n); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? n / 86400000 : NaN; };
exports.dayNumber = dayNumber;
const dday = (target, now) => { const diff = (0, exports.dayNumber)(target) - (0, exports.dayNumber)(key(now)); return !Number.isFinite(diff) ? 'D-Day' : diff === 0 ? 'D-DAY' : diff > 0 ? 'D-' + diff : 'D+' + (-diff); };
exports.dday = dday;
exports.initialState = { now: Date.now(), item: null, ready: false, editing: false, title: '', date: '', busy: false, error: '' };
const command = dispatch => { dispatch({ type: 'tick', now: Date.now() }); return (0, uebersicht_1.run)('/bin/cat ' + file + ' 2>/dev/null || /bin/echo null').then(raw => { let item = null; try {
    const x = JSON.parse(raw);
    if (x && typeof x.title === 'string' && Number.isFinite((0, exports.dayNumber)(x.date)))
        item = x;
}
catch (e) { } dispatch({ type: 'load', item }); }).catch(() => dispatch({ type: 'error', error: '읽기 실패' })); };
exports.command = command;
exports.refreshFrequency = 60000;
const updateState = (e, s) => { switch (e.type) {
    case 'tick': return { ...s, now: e.now };
    case 'load': return s.busy || s.editing ? s : { ...s, item: e.item, ready: true };
    case 'edit': return { ...s, editing: true, title: s.item ? s.item.title : '', date: s.item ? s.item.date : key(new Date(s.now)), error: '' };
    case 'cancel': return { ...s, editing: false, error: '' };
    case 'title': return { ...s, title: e.value };
    case 'date': return { ...s, date: e.value };
    case 'busy': return { ...s, busy: true, error: '' };
    case 'saved': return { ...s, busy: false, editing: false, item: e.item, error: '' };
    case 'error': return { ...s, busy: false, error: e.error };
    default: return s;
} };
exports.updateState = updateState;
const save = (item, dispatch) => { dispatch({ type: 'busy' }); return (0, uebersicht_1.run)('/bin/mkdir -p ' + dir + ' && tmp=$(/usr/bin/mktemp ' + dir + '/.dday.XXXXXX) && ( /usr/bin/printf %s ' + quote(JSON.stringify(item)) + ' > "$tmp" && /bin/mv -f "$tmp" ' + file + ' || { /bin/rm -f "$tmp"; exit 1; } )').then(() => dispatch({ type: 'saved', item })).catch(() => dispatch({ type: 'error', error: '저장 실패' })); };
exports.className = `top:40px;left:199px;width:155px;color:#fff5f3;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif; .glass{box-sizing:border-box;height:155px;position:relative;overflow:hidden;border:1px solid #f5e7f444;border-radius:21px;padding:13px;background:linear-gradient(155deg,#666b9de6,#a98daee6 65%,#d5a2ade6);box-shadow:0 8px 24px #11234344,inset 0 1px 1px #ffffff30;} .title{font-size:11px;font-weight:650;display:flex;align-items:center;justify-content:space-between;} button{border:0;cursor:pointer;font:inherit;color:inherit;background:#ffffff25;border-radius:6px;padding:3px 6px;} .count{font-size:28px;font-weight:650;letter-spacing:-1px;color:#fff1d9;margin-top:12px;white-space:nowrap;} .label{font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:4px;}.date{font-size:10px;opacity:.85;margin-top:3px;}.sky{position:absolute;inset:auto 0 0;width:100%;height:33px;pointer-events:none;}.entry{display:grid;gap:5px;margin-top:7px;}input{font:inherit;font-size:10px;box-sizing:border-box;color:white;background:#ffffff22;border:1px solid #ffffff55;border-radius:5px;padding:4px;width:100%;min-width:0;color-scheme:dark;}input::placeholder{color:#fff9;} .actions{display:flex;gap:3px;font-size:9px;}.error{font-size:9px;color:#ffe1bf;} ${layout_jsx_1.layoutCSS}`;
const layout = (0, layout_jsx_1.makeLayout)('dday', 'D-Day');
const Art = () => React.createElement("svg", { className: "sky", viewBox: "0 0 155 33", preserveAspectRatio: "none" },
    React.createElement("circle", { cx: "118", cy: "14", r: "11", fill: "#f4bfac" }),
    React.createElement("path", { d: "M0 33V27L14 19L26 26L39 14L53 26L68 19L82 28L95 20L106 27L117 18L129 27L142 15L155 24V33Z", fill: "#465578" }),
    React.createElement("path", { d: "M0 33V30L19 26L35 31L58 25L75 30L97 25L120 30L141 25L155 29V33Z", fill: "#30446b" }));
const render = (s, dispatch) => React.createElement(layout_jsx_1.Movable, { layout: layout },
    React.createElement("div", { className: "glass" },
        React.createElement("div", { className: "title" },
            React.createElement("span", null, "\uB098\uC758 \uB514\uB370\uC774"),
            !s.editing ? React.createElement("button", { title: "D-Day \uC124\uC815", disabled: !s.ready, onClick: () => dispatch({ type: 'edit' }) }, "\u2699") : null),
        s.editing ? React.createElement("form", { className: "entry", onSubmit: e => { e.preventDefault(); const title = s.title.trim(); if (title && Number.isFinite((0, exports.dayNumber)(s.date)) && !s.busy)
                save({ title, date: s.date }, dispatch); } },
            React.createElement("input", { placeholder: "\uC81C\uBAA9", value: s.title, maxLength: 40, required: true, onChange: e => dispatch({ type: 'title', value: e.target.value }) }),
            React.createElement("input", { type: "date", required: true, value: s.date, onChange: e => dispatch({ type: 'date', value: e.target.value }) }),
            React.createElement("div", { className: "actions" },
                React.createElement("button", { type: "submit", disabled: s.busy }, "\uC800\uC7A5"),
                React.createElement("button", { type: "button", disabled: s.busy, onClick: () => dispatch({ type: 'cancel' }) }, "\uCDE8\uC18C"),
                React.createElement("button", { type: "button", disabled: s.busy, onClick: () => save(null, dispatch) }, "\uC0AD\uC81C")),
            React.createElement("span", { className: "error" }, s.error)) : React.createElement("div", null,
            React.createElement("div", { className: "count" }, s.item ? (0, exports.dday)(s.item.date, new Date(s.now)) : 'D-Day'),
            React.createElement("div", { className: "label", title: s.item ? s.item.title : '' }, s.item ? s.item.title : '날짜를 설정해요'),
            React.createElement("div", { className: "date" }, s.item ? s.item.date : '⚙ 버튼으로 등록'),
            React.createElement(Art, null))));
exports.render = render;

},
"07-focus.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = exports.className = exports.command = exports.refreshFrequency = exports.updateState = exports.initialState = exports.formatTime = exports.stats = exports.action = exports.settle = exports.timeLeft = exports.normalize = exports.fresh = exports.dayKey = void 0;
const companion_data_js_1 = require("./lib/companion-data.js");
const layout_jsx_1 = require("./lib/layout.jsx");
const uebersicht_1 = require("uebersicht");
const dir = '"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const file = dir + '/focus.json';
const quote = s => "'" + String(s).replace(/'/g, "'\"'\"'") + "'";
const pad = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
exports.dayKey = dayKey;
const dayAt = n => (0, exports.dayKey)(new Date(n));
const minute = 60000;
const maxMinute = 120;
const minValue = (n, min, max, fallback) => Number.isInteger(n) && n >= min && n <= max ? n : fallback;
const fresh = () => ({ version: 1, focus: 25, rest: 5, phase: 'focus', remaining: 25 * minute, started: null, days: {} });
exports.fresh = fresh;
const duration = m => (m.phase === 'focus' ? m.focus : m.rest) * minute;
const normalize = m => {
    if (!m || m.version !== 1 || typeof m !== 'object')
        return (0, exports.fresh)();
    const focus = minValue(m.focus, 1, maxMinute, 25), rest = minValue(m.rest, 1, 60, 5), phase = m.phase === 'rest' ? 'rest' : 'focus';
    const limit = (phase === 'focus' ? focus : rest) * minute;
    const remaining = Number.isFinite(m.remaining) ? Math.max(0, Math.min(limit, m.remaining)) : limit;
    const started = Number.isFinite(m.started) && m.started > 0 && remaining > 0 ? m.started : null;
    const days = {};
    if (m.days && typeof m.days === 'object')
        Object.keys(m.days).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-90).forEach(k => { const d = m.days[k]; if (d && Number.isFinite(d.ms) && d.ms >= 0 && Number.isInteger(d.sessions) && d.sessions >= 0)
            days[k] = { ms: d.ms, sessions: d.sessions }; });
    return { version: 1, focus, rest, phase, remaining: remaining || limit, started, days };
};
exports.normalize = normalize;
const elapsed = (m, now) => m.started === null ? 0 : Math.max(0, Math.min(m.remaining, now - m.started));
const timeLeft = (m, now) => Math.max(0, m.remaining - elapsed(m, now));
exports.timeLeft = timeLeft;
const addSegment = (days, start, end, completed = false) => {
    const result = { ...days };
    let t = start;
    while (t < end) {
        const date = new Date(t), next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
        const stop = Math.min(end, next);
        if (stop <= t)
            break;
        const k = dayAt(t), d = result[k] || { ms: 0, sessions: 0 };
        result[k] = { ...d, ms: d.ms + stop - t };
        t = stop;
    }
    if (completed) {
        const k = dayAt(end), d = result[k] || { ms: 0, sessions: 0 };
        result[k] = { ...d, sessions: d.sessions + 1 };
    }
    return Object.fromEntries(Object.keys(result).sort().slice(-90).map(k => [k, result[k]]));
};
const stop = (m, now, complete = false) => {
    if (m.started === null)
        return m;
    const spent = elapsed(m, now), end = m.started + spent;
    const days = m.phase === 'focus' ? addSegment(m.days, m.started, end, complete) : m.days;
    return { ...m, days, remaining: m.remaining - spent, started: null };
};
// Finish exactly once at the scheduled deadline. The next phase waits for Start.
const settle = (m, now) => {
    if (m.started === null || (0, exports.timeLeft)(m, now) > 0)
        return m;
    const done = stop(m, now, true), phase = m.phase === 'focus' ? 'rest' : 'focus';
    return { ...done, phase, remaining: (phase === 'focus' ? m.focus : m.rest) * minute };
};
exports.settle = settle;
const action = (input, type, now, value) => {
    const m = (0, exports.settle)(input, now);
    if (type === 'start')
        return m.started !== null ? m : { ...m, started: now };
    if (type === 'pause')
        return stop(m, now);
    if (type === 'reset') {
        const s = stop(m, now);
        return { ...s, remaining: duration(s) };
    }
    if (type === 'phase') {
        if (m.started !== null)
            return m;
        const phase = value === 'rest' ? 'rest' : 'focus';
        if (phase === m.phase)
            return m;
        return { ...m, phase, remaining: (phase === 'focus' ? m.focus : m.rest) * minute };
    }
    if (type === 'settings' && m.started === null) {
        const focus = minValue(Number(value.focus), 1, maxMinute, m.focus), rest = minValue(Number(value.rest), 1, 60, m.rest);
        return { ...m, focus, rest, remaining: (m.phase === 'focus' ? focus : rest) * minute };
    }
    return m;
};
exports.action = action;
const stats = (m, now) => {
    const days = m.phase === 'focus' && m.started !== null ? addSegment(m.days, m.started, m.started + elapsed(m, now)) : m.days;
    const today = days[dayAt(now)] || { ms: 0, sessions: 0 };
    const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() - 6 + i); const k = (0, exports.dayKey)(d); return { key: k, label: ['일', '월', '화', '수', '목', '금', '토'][d.getDay()], ms: (days[k] || {}).ms || 0 }; });
    return { ...today, week };
};
exports.stats = stats;
const formatTime = ms => { const n = Math.max(0, Math.ceil(ms / 1000)); return `${pad(Math.floor(n / 60))}:${pad(n % 60)}`; };
exports.formatTime = formatTime;
const formatTotal = ms => { const n = Math.floor(ms / minute); return n >= 60 ? `${Math.floor(n / 60)}시간 ${n % 60}분` : `${n}분`; };
let model = null, loading = false, queue = Promise.resolve(), saveVersion = 0, dirty = false;
exports.initialState = { model: (0, exports.fresh)(), now: Date.now(), ready: false, error: '', editing: false, focus: '25', rest: '5' };
const updateState = (e, s) => {
    if (e.type === 'snapshot')
        return { ...s, model: e.model, now: e.now, ready: true };
    if (e.type === 'status')
        return { ...s, error: e.error };
    if (e.type === 'edit')
        return { ...s, editing: true, focus: String(s.model.focus), rest: String(s.model.rest) };
    if (e.type === 'cancel')
        return { ...s, editing: false };
    if (e.type === 'field')
        return { ...s, [e.key]: e.value };
    if (e.type === 'close')
        return { ...s, editing: false };
    return s;
};
exports.updateState = updateState;
const snapshot = (dispatch, now = Date.now()) => { (0, companion_data_js_1.publishSignal)('focus', { active: model.phase === 'focus' && model.started !== null && (0, exports.timeLeft)(model, now) > 0, at: now }); dispatch({ type: 'snapshot', model, now }); };
const persist = dispatch => {
    const data = JSON.stringify(model), ticket = ++saveVersion;
    dirty = false;
    queue = queue.catch(() => { }).then(() => (0, uebersicht_1.run)('/bin/mkdir -p ' + dir + ' && tmp=$(/usr/bin/mktemp ' + dir + '/.focus.XXXXXX) && ( /usr/bin/printf %s ' + quote(data) + ' > "$tmp" && /bin/mv -f "$tmp" ' + file + ' || { /bin/rm -f "$tmp"; exit 1; } )')).then(() => { if (ticket === saveVersion)
        dispatch({ type: 'status', error: '' }); }).catch(() => { if (ticket === saveVersion) {
        dirty = true;
        dispatch({ type: 'status', error: '저장 실패 · 자동 재시도' });
    } });
};
exports.refreshFrequency = 1000;
let lastRetry = 0;
const command = dispatch => {
    if (model === null) {
        if (loading)
            return;
        loading = true;
        return (0, uebersicht_1.run)('if [ -e ' + file + ' ]; then /bin/cat ' + file + '; else /bin/echo null; fi').then(raw => { let parsed; try {
            parsed = JSON.parse(raw);
        }
        catch (e) {
            throw Error('invalid data');
        } model = (0, exports.normalize)(parsed); const now = Date.now(), next = (0, exports.settle)(model, now); if (next !== model) {
            model = next;
            persist(dispatch);
        } snapshot(dispatch, now); dispatch({ type: 'status', error: '' }); }).catch(() => dispatch({ type: 'status', error: '기록 읽기 실패 · 다시 시도 중' })).finally(() => { loading = false; });
    }
    const now = Date.now(), next = (0, exports.settle)(model, now);
    if (next !== model) {
        model = next;
        persist(dispatch);
    }
    else if (dirty && now - lastRetry > 10000) {
        lastRetry = now;
        persist(dispatch);
    }
    snapshot(dispatch, now);
};
exports.command = command;
const interact = (type, dispatch, value) => { if (!model || document.documentElement.getAttribute('data-jiji-layout-edit') === '1')
    return; const now = Date.now(); const next = (0, exports.action)(model, type, now, value); if (next !== model) {
    model = next;
    persist(dispatch);
} snapshot(dispatch, now); };
exports.className = `top:207px;left:32px;width:322px;color:#55463f;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif; .glass{position:relative;box-sizing:border-box;height:194px;overflow:hidden;border:1px solid #fff3da9c;border-radius:21px;padding:12px 14px;background:linear-gradient(135deg,#f3e4ccf2,#dbc8b9f2 56%,#c9b2b4ed);box-shadow:0 8px 24px #11234344,inset 0 1px 1px #ffffff85;} .heading{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;letter-spacing:-.3px;} button{font:inherit;border:0;border-radius:7px;cursor:pointer;color:#654c46;background:#fff5e580;padding:4px 7px;}button:hover{background:#fff7e9;}button:disabled{opacity:.45;cursor:default;} .main{display:flex;align-items:center;gap:10px;margin-top:6px;} .dial{flex:0 0 105px;width:105px;height:105px;} .detail{flex:1;min-width:0;} .tabs{display:flex;gap:4px;margin-bottom:6px;font-size:10px;} .tabs .selected{background:#a65e6e;color:#fff5ed;} .statlabel{font-size:10px;color:#79645c;} .total{font-size:19px;line-height:1.35;font-weight:700;letter-spacing:-.6px;} .sessions{font-size:10px;color:#79645c;} .buttons{display:flex;gap:5px;margin-top:8px;font-size:10px;} .buttons .primary{background:#a65e6e;color:#fff7ec;font-weight:700;min-width:56px;} .week{display:flex;align-items:flex-end;gap:5px;height:28px;margin-top:3px;} .day{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;height:27px;font-size:8px;color:#78605b;} .bar{width:70%;max-width:20px;border-radius:3px 3px 1px 1px;background:#ae8797;min-height:2px;} .day:last-child .bar{background:#a65e6e;} .foot{font-size:9px;position:absolute;bottom:9px;left:14px;color:#795d57;} .settings{display:grid;gap:8px;margin-top:13px;font-size:11px;} .settings label{display:flex;align-items:center;justify-content:space-between;} .settings input{width:74px;padding:5px 6px;border:1px solid #bca89c;border-radius:6px;color:#58463e;background:#fff4e7;font:inherit;} .actions{display:flex;gap:5px;} ${layout_jsx_1.layoutCSS}`;
const layout = (0, layout_jsx_1.makeLayout)('focus', '집중 타이머');
const Dial = ({ m, now }) => { const left = (0, exports.timeLeft)(m, now), ratio = Math.max(0, Math.min(1, left / duration(m))), color = m.phase === 'focus' ? '#a65e6e' : '#648c76'; return React.createElement("svg", { className: "dial", viewBox: "0 0 110 110", "aria-label": (0, exports.formatTime)(left) },
    React.createElement("circle", { cx: "55", cy: "55", r: "47", fill: "#fff3df70", stroke: "#bda99b", strokeWidth: "1" }),
    React.createElement("circle", { cx: "55", cy: "55", r: "41", fill: "none", stroke: "#bca99c77", strokeWidth: "4" }),
    React.createElement("circle", { cx: "55", cy: "55", r: "41", fill: "none", stroke: color, strokeWidth: "4", strokeLinecap: "round", strokeDasharray: `${ratio * 257.61} 257.61`, transform: "rotate(-90 55 55)" }),
    React.createElement("text", { x: "55", y: "56", fontSize: "24", fontWeight: "650", textAnchor: "middle", fill: "#57463f", style: { fontVariantNumeric: 'tabular-nums' } }, (0, exports.formatTime)(left)),
    React.createElement("text", { x: "55", y: "70", fontSize: "9", letterSpacing: "1.5", textAnchor: "middle", fill: "#8e7066" }, m.phase === 'focus' ? 'FOCUS' : 'REST'),
    React.createElement("path", { d: "M45 83q-3-7 4-7l2-5 4 4 4-4 2 5q7 0 4 7q-3 5-10 5t-10-5z", fill: "#57463f" }),
    React.createElement("circle", { cx: "51", cy: "81", r: "1.4", fill: "#fff3dd" }),
    React.createElement("circle", { cx: "59", cy: "81", r: "1.4", fill: "#fff3dd" })); };
const render = (s, dispatch) => { const m = s.model, st = (0, exports.stats)(m, s.now), peak = Math.max(minute, ...st.week.map(d => d.ms)); return React.createElement(layout_jsx_1.Movable, { layout: layout },
    React.createElement("div", { className: "glass" },
        React.createElement("div", { className: "heading" },
            React.createElement("span", null, "\uC9C0\uC9C0\uC640 \uD568\uAED8 \uC9D1\uC911\uD558\uAE30"),
            !s.editing ? React.createElement("button", { title: "\uC9D1\uC911 \uC2DC\uAC04 \uC124\uC815", disabled: !s.ready || m.started !== null, onClick: () => dispatch({ type: 'edit' }) }, "\u2699") : null),
        s.editing ? React.createElement("form", { className: "settings", onSubmit: e => { e.preventDefault(); if (!Number.isInteger(Number(s.focus)) || Number(s.focus) < 1 || Number(s.focus) > 120 || !Number.isInteger(Number(s.rest)) || Number(s.rest) < 1 || Number(s.rest) > 60)
                return; interact('settings', dispatch, { focus: s.focus, rest: s.rest }); dispatch({ type: 'close' }); } },
            React.createElement("label", null,
                "\uC9D1\uC911 \uC2DC\uAC04 (\uBD84)",
                React.createElement("input", { type: "number", min: "1", max: "120", required: true, value: s.focus, onChange: e => dispatch({ type: 'field', key: 'focus', value: e.target.value }) })),
            React.createElement("label", null,
                "\uD734\uC2DD \uC2DC\uAC04 (\uBD84)",
                React.createElement("input", { type: "number", min: "1", max: "60", required: true, value: s.rest, onChange: e => dispatch({ type: 'field', key: 'rest', value: e.target.value }) })),
            React.createElement("div", { className: "actions" },
                React.createElement("button", { type: "submit" }, "\uC800\uC7A5"),
                React.createElement("button", { type: "button", onClick: () => dispatch({ type: 'cancel' }) }, "\uCDE8\uC18C"))) : React.createElement("div", null,
            React.createElement("div", { className: "main" },
                React.createElement(Dial, { m: m, now: s.now }),
                React.createElement("div", { className: "detail" },
                    React.createElement("div", { className: "tabs" },
                        React.createElement("button", { className: m.phase === 'focus' ? 'selected' : '', disabled: !s.ready || m.started !== null, onClick: () => interact('phase', dispatch, 'focus') }, "\uC9D1\uC911"),
                        React.createElement("button", { className: m.phase === 'rest' ? 'selected' : '', disabled: !s.ready || m.started !== null, onClick: () => interact('phase', dispatch, 'rest') }, "\uD734\uC2DD")),
                    React.createElement("div", { className: "statlabel" }, "\uC624\uB298\uC758 \uC9D1\uC911 \uC2DC\uAC04"),
                    React.createElement("div", { className: "total" }, formatTotal(st.ms)),
                    React.createElement("div", { className: "sessions" },
                        "\uC644\uB8CC ",
                        st.sessions,
                        "\uD68C \u00B7 \uCD5C\uADFC 7\uC77C"),
                    React.createElement("div", { className: "buttons" },
                        React.createElement("button", { className: "primary", disabled: !s.ready, onClick: () => interact(m.started === null ? 'start' : 'pause', dispatch) }, m.started === null ? '▶ 시작' : 'Ⅱ 정지'),
                        React.createElement("button", { disabled: !s.ready, onClick: () => interact('reset', dispatch) }, "\u21BA \uCD08\uAE30\uD654")))),
            React.createElement("div", { className: "week" }, st.week.map(d => React.createElement("div", { className: "day", key: d.key, title: `${d.key} · ${formatTotal(d.ms)}` },
                React.createElement("div", { className: "bar", style: { height: Math.max(2, Math.round(d.ms / peak * 15)) + 'px', opacity: d.ms ? 1 : .35 } }),
                React.createElement("span", null, d.label))))),
        React.createElement("div", { className: "foot" }, s.error || (!s.ready ? '기록 불러오는 중…' : s.editing ? '실행 중에는 설정을 변경할 수 없어요' : '다음 단계는 직접 시작 · 기록 자동 저장')))); };
exports.render = render;

},
"08-settings.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = exports.className = exports.command = exports.updateState = exports.initialState = exports.decodeMenu = exports.refreshFrequency = void 0;
const performance_js_1 = require("./lib/performance.js");
const uebersicht_1 = require("uebersicht");
const layout_jsx_1 = require("./lib/layout.jsx");
const preferences_js_1 = require("./lib/preferences.js");
const presets_js_1 = require("./lib/presets.js");
exports.refreshFrequency = 1000;
let lastEco = false;
let loaded = false, loading = false, saving = false, polling = false, lastCommand = '', lastActive = false, panelOpen = false;
const ecoPath = '"$HOME/Library/Application Support/Jiji Desktop/Jiji-data/economy.txt"';
const menuPath = '"$HOME/Library/Application Support/Jiji Desktop/Jiji-data/menu-bridge.json"';
// Heartbeat disappears on quit and expires on crash; only known actions are accepted.
const decodeMenu = (raw, now = Date.now()) => {
    try {
        const x = JSON.parse(raw);
        const age = now - x.heartbeat;
        if (!Number.isFinite(age) || age < -5000 || age > 15000)
            return { active: false, action: null };
        const c = x.command, valid = c && typeof c.id === 'string' && (['settings', 'edit', 'done'].includes(c.action) || (0, presets_js_1.parseAction)(c.action)) && Number.isFinite(c.at) && now - c.at >= -5000 && now - c.at <= 20000;
        return { active: x.hideLauncher === true, action: valid ? c : null };
    }
    catch (e) {
        return { active: false, action: null };
    }
};
exports.decodeMenu = decodeMenu;
const pollMenu = dispatch => {
    if (polling)
        return;
    polling = true;
    return (0, uebersicht_1.run)('(/bin/cat ' + menuPath + ' 2>/dev/null || /bin/echo null); /usr/bin/printf \"\\n__JIJI_ECO__\\n\"; /bin/cat ' + ecoPath + ' 2>/dev/null || true').then(raw => {
        const parts = String(raw).split('\n__JIJI_ECO__\n');
        const eco = (parts[1] || '').trim() === '1';
        (0, performance_js_1.setEconomy)(eco);
        if (eco !== lastEco) {
            lastEco = eco;
            dispatch({ type: 'economy', value: eco });
        }
        const m = (0, exports.decodeMenu)(parts[0]);
        if (m.active !== lastActive) {
            lastActive = m.active;
            dispatch({ type: 'menuActive', value: m.active });
        }
        if (m.action && m.action.id !== lastCommand && !saving) {
            const display = (0, presets_js_1.parseDisplayAction)(m.action.action);
            if (display && (panelOpen || (typeof document !== 'undefined' && document.documentElement.getAttribute('data-jiji-layout-edit') === '1')))
                return;
            lastCommand = m.action.id;
            if (m.action.action === 'settings')
                dispatch({ type: 'menuOpen' });
            else if ((0, presets_js_1.parseAction)(m.action.action))
                return applyMode(m.action.action, dispatch);
            else
                (0, layout_jsx_1.setEditMode)(m.action.action === 'edit');
        }
    }).catch(() => { if (lastActive) {
        lastActive = false;
        dispatch({ type: 'menuActive', value: false });
    } }).finally(() => { polling = false; });
};
exports.initialState = { ready: false, open: false, economy: false, menuActive: false, tab: 'widgets', id: 'calendar', slot: 0, saved: (0, preferences_js_1.freshPreferences)(), draft: (0, preferences_js_1.freshPreferences)(), error: '', busy: false, confirmReset: false, confirmPreset: null };
const updateState = (e, s) => {
    switch (e.type) {
        case 'economy': return { ...s, economy: e.value };
        case 'loaded': return { ...s, ready: true, saved: e.p, draft: e.p, error: '' };
        case 'presetApplied': return { ...s, busy: false, saved: e.p, draft: e.p, open: false, error: '', confirmReset: false };
        case 'presetNotice': return { ...s, busy: false, error: e.message };
        case 'menuActive': return { ...s, menuActive: e.value };
        case 'menuOpen': return s.open ? s : { ...s, open: true, tab: 'widgets', draft: s.saved, error: '', confirmReset: false };
        case 'open': return { ...s, open: true, tab: 'widgets', draft: s.saved, error: '', confirmReset: false };
        case 'close': return { ...s, open: false, draft: s.saved, error: '', confirmReset: false };
        case 'tab': return { ...s, tab: e.tab, confirmReset: false, confirmPreset: null };
        case 'confirmPreset': return { ...s, confirmPreset: e.id };
        case 'id': return { ...s, id: e.id };
        case 'slot': return { ...s, slot: e.slot };
        case 'draft': return { ...s, draft: e.p, error: '', confirmReset: false };
        case 'busy': return { ...s, busy: true, error: '', confirmPreset: null };
        case 'saved': return { ...s, busy: false, saved: e.p, draft: e.p, open: false, error: '', confirmReset: false };
        case 'error': return { ...s, busy: false, error: e.message };
        case 'confirm': return { ...s, confirmReset: true };
        default: return s;
    }
};
exports.updateState = updateState;
const command = dispatch => {
    if (loaded)
        return pollMenu(dispatch);
    if (loading)
        return;
    loading = true;
    return (0, preferences_js_1.loadPreferences)().then(p => { loaded = true; (0, preferences_js_1.previewPreferences)(p); dispatch({ type: 'loaded', p }); return pollMenu(dispatch); }).catch(() => dispatch({ type: 'error', message: '설정 읽기 실패 · 자동 재시도 중' })).finally(() => { loading = false; });
};
exports.command = command;
const applyMode = async (action, dispatch) => {
    if (saving)
        return;
    saving = true;
    dispatch({ type: 'busy' });
    try {
        const r = await (0, presets_js_1.executePreset)(action);
        if (r.preferences)
            dispatch({ type: 'presetApplied', p: r.preferences });
        else
            dispatch({ type: 'presetNotice', message: r.message });
        await (0, presets_js_1.report)(r.message);
    }
    catch (e) {
        const message = e.message || '프리셋 처리 실패';
        dispatch({ type: 'error', message });
        try {
            await (0, presets_js_1.report)(message, false);
        }
        catch (_) { }
    }
    finally {
        saving = false;
    }
};
const syncScreen = async (dispatch) => { if (saving)
    return; saving = true; dispatch({ type: 'busy' }); try {
    const n = await (0, layout_jsx_1.syncLayout)();
    dispatch({ type: 'presetNotice', message: n ? `${n}개 위젯 동기화 완료 · 다른 화면에 잠시 후 반영됩니다.` : '현재 화면에 표시된 위젯이 없습니다.' });
}
catch (e) {
    dispatch({ type: 'error', message: e.message || '위치 동기화 실패' });
}
finally {
    saving = false;
} };
const maintenance = async (action, dispatch) => { if (saving)
    return; saving = true; dispatch({ type: 'busy' }); try {
    const raw = await (0, uebersicht_1.run)(performance_js_1.helper + ' ' + action);
    if (action.startsWith('economy ')) {
        const value = action.endsWith('1');
        lastEco = value;
        (0, performance_js_1.setEconomy)(value);
        dispatch({ type: 'economy', value });
    }
    dispatch({ type: 'presetNotice', message: String(raw).trim() || '완료' });
}
catch (e) {
    dispatch({ type: 'error', message: '작업 실패 · 터미널 진단 명령을 확인하세요.' });
}
finally {
    saving = false;
} };
const update = (p, dispatch) => { (0, preferences_js_1.previewPreferences)(p); dispatch({ type: 'draft', p }); };
const changeWidget = (s, dispatch, patch) => update({ ...s.draft, widgets: { ...s.draft.widgets, [s.id]: { ...s.draft.widgets[s.id], ...patch } } }, dispatch);
const changeLink = (s, dispatch, patch) => { const links = s.draft.links.map((x, i) => i === s.slot ? { ...x, ...patch } : x); update({ ...s.draft, links }, dispatch); };
const close = (s, dispatch) => { if (saving)
    return; (0, preferences_js_1.previewPreferences)(s.saved); dispatch({ type: 'close' }); };
const save = (s, dispatch) => {
    if (saving)
        return;
    const p = (0, preferences_js_1.normalizePreferences)(s.draft);
    for (let i = 0; i < p.links.length; i++) {
        const error = (0, preferences_js_1.validateLink)(p.links[i]);
        if (error) {
            dispatch({ type: 'tab', tab: 'links' });
            dispatch({ type: 'slot', slot: i });
            dispatch({ type: 'error', message: `바로가기 ${i + 1}: ${error}` });
            return;
        }
    }
    saving = true;
    dispatch({ type: 'busy' });
    return (0, preferences_js_1.savePreferences)(p).then(() => { (0, preferences_js_1.previewPreferences)(p); dispatch({ type: 'saved', p }); }).catch(() => dispatch({ type: 'error', message: '설정 저장 실패 · 다시 시도해 주세요.' })).finally(() => { saving = false; });
};
exports.className = `bottom:24px;left:24px;z-index:2000;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;color:#faf1f3;font-size:12px; .jiji-settings{position:relative;width:max-content;max-width:calc(100vw - 48px);}button,select,input{font:inherit;box-sizing:border-box;}button{cursor:pointer;color:inherit;border:0;}button:disabled{opacity:.45;cursor:default;}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #ffd1e0;outline-offset:2px;}.launcher{display:flex;align-items:center;gap:8px;background:linear-gradient(145deg,#435c85ed,#283b60ed);border:1px solid #a9bddc77;border-radius:13px;padding:9px 13px;box-shadow:0 6px 22px #17274455,inset 0 1px 0 #ffffff30;font-size:11px;letter-spacing:.15px;}.menu-managed .launcher{display:none;}.menu-managed .panel{bottom:0;}.launcher .spark{color:#ffd4ac;font-size:14px;}.panel{box-sizing:border-box;position:absolute;bottom:42px;left:0;width:355px;max-width:calc(100vw - 48px);max-height:calc(100vh - 100px);overflow:auto;scrollbar-width:thin;border:1px solid #b5c1e078;border-radius:21px;padding:17px;background:linear-gradient(155deg,#354f78fa,#4f5078fa 53%,#66536ffa);box-shadow:0 18px 45px #12203999,inset 0 1px 0 #ffffff25;}.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;}.eyebrow{font-size:9px;letter-spacing:1.5px;color:#d5cce5;}.heading{font-size:18px;font-weight:700;margin-top:3px;}.close{background:#ffffff18;border-radius:8px;padding:5px 9px;}.tabs{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:3px;background:#182d5055;border-radius:10px;margin-bottom:13px;}.tabs button{background:transparent;color:#ded9ee;padding:7px 4px;border-radius:7px;font-size:11px;}.tabs .active{background:#a8aed34d;color:white;font-weight:650;}.widget-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:13px;}.widget-grid button{display:flex;align-items:center;justify-content:space-between;text-align:left;padding:7px 8px;background:#ffffff0d;border:1px solid #ffffff12;border-radius:8px;font-size:10px;}.widget-grid button.active{background:#bdc9e83d;border-color:#d9dff476;}.dot{width:6px;height:6px;border-radius:50%;background:#b6d5be;flex:none;}.dot.off{background:#ffffff33;}.section{border:1px solid #ffffff20;background:#172a4727;border-radius:12px;padding:11px;}.section-title{font-weight:700;margin-bottom:10px;}.line{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:8px 0;color:#f4edf8;font-size:11px;}.line:first-child{margin-top:0;}.line:last-child{margin-bottom:0;}.line input[type=checkbox]{accent-color:#db9fb9;width:16px;height:16px;}.range{width:100%;accent-color:#e4a8bb;display:block;margin:1px 0 8px;}.value{color:#f9d3c7;font-variant-numeric:tabular-nums;}.select,.field{background:#1b2c4c80;color:#fff;border:1px solid #c1c3dc42;border-radius:7px;padding:7px 8px;min-width:0;width:100%;}.select option{background:#34415e;color:#fff;}.slot-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-bottom:10px;}.slot-grid button{background:#ffffff15;border-radius:8px;padding:7px;}.slot-grid .active{background:#e0b3c5;color:#513b54;font-weight:700;}.form-label{display:block;margin:8px 0 4px;font-size:10px;color:#e2d8ed;}.hint{font-size:10px;line-height:1.5;color:#dcd4e9;margin-top:9px;}.action{background:#ffffff17;border:1px solid #ffffff26;border-radius:8px;padding:8px 10px;text-align:center;font-size:11px;}.full{width:100%;margin-top:8px;}.footer{display:flex;gap:7px;margin-top:13px;}.footer button{flex:1;}.primary{background:#e7b3c5;color:#513b54;font-weight:700;}.error{margin-top:8px;color:#ffd6b8;font-size:10px;line-height:1.5;}.reset{color:#f8c9c5;}.divider{height:1px;background:#ffffff20;margin:12px 0;}`;
const ids = Object.keys(preferences_js_1.widgetNames);
const render = (s, dispatch) => {
    panelOpen = s.open;
    const w = s.draft.widgets[s.id], link = s.draft.links[s.slot];
    return React.createElement("div", { className: "jiji-settings" + (s.menuActive ? " menu-managed" : "") },
        React.createElement("button", { className: "launcher", disabled: !s.ready || s.busy, title: "Jiji Desktop \uD1B5\uD569 \uC124\uC815", onClick: () => s.open ? close(s, dispatch) : dispatch({ type: 'open' }) },
            React.createElement("span", { className: "spark" }, "\u2726"),
            React.createElement("span", null, "Jiji Desktop"),
            React.createElement("span", null,
                "\u2699 ",
                s.ready ? '설정' : '불러오는 중')),
        !s.ready && s.error ? React.createElement("div", { className: "error" }, s.error) : null,
        s.open ? React.createElement("div", { className: "panel", role: "dialog", "aria-label": "Jiji Desktop \uC124\uC815" },
            React.createElement("div", { className: "top" },
                React.createElement("div", null,
                    React.createElement("div", { className: "eyebrow" }, "JIJI DESKTOP \u00B7 TWILIGHT"),
                    React.createElement("div", { className: "heading" }, "\uB098\uB9CC\uC758 \uC791\uC5C5\uC2E4")),
                React.createElement("button", { className: "close", disabled: s.busy, onClick: () => close(s, dispatch) }, "\uB2EB\uAE30 \u00D7")),
            React.createElement("div", { className: "tabs" }, [['widgets', '위젯'], ['links', '바로가기'], ['layout', '배치'], ['presets', '프리셋'], ['maintenance', '관리']].map(([tab, label]) => React.createElement("button", { key: tab, disabled: s.busy, className: s.tab === tab ? 'active' : '', onClick: () => dispatch({ type: 'tab', tab }) }, label))),
            s.tab === 'widgets' ? React.createElement("div", null,
                React.createElement("div", { className: "widget-grid" }, ids.map(id => React.createElement("button", { key: id, disabled: s.busy, className: s.id === id ? 'active' : '', onClick: () => dispatch({ type: 'id', id }) },
                    preferences_js_1.widgetNames[id],
                    React.createElement("span", { className: 'dot ' + (s.draft.widgets[id].visible ? '' : 'off') })))),
                React.createElement("div", { className: "section" },
                    React.createElement("div", { className: "section-title" }, preferences_js_1.widgetNames[s.id]),
                    React.createElement("label", { className: "line" },
                        "\uC704\uC82F \uD45C\uC2DC",
                        React.createElement("input", { type: "checkbox", checked: w.visible, disabled: s.busy, onChange: e => changeWidget(s, dispatch, { visible: e.target.checked }) })),
                    React.createElement("label", { className: "line" },
                        "\uD06C\uAE30",
                        React.createElement("span", { className: "value" },
                            w.scale,
                            "%")),
                    React.createElement("input", { "aria-label": "\uC704\uC82F \uD06C\uAE30", className: "range", type: "range", min: "70", max: "150", step: "5", value: w.scale, disabled: s.busy, onChange: e => changeWidget(s, dispatch, { scale: Number(e.target.value) }) }),
                    React.createElement("label", { className: "line" },
                        "\uD22C\uBA85\uB3C4",
                        React.createElement("span", { className: "value" },
                            w.opacity,
                            "%")),
                    React.createElement("input", { "aria-label": "\uC704\uC82F \uD22C\uBA85\uB3C4", className: "range", type: "range", min: "25", max: "100", step: "5", value: w.opacity, disabled: s.busy, onChange: e => changeWidget(s, dispatch, { opacity: Number(e.target.value) }) }),
                    React.createElement("label", { className: "form-label", htmlFor: "jiji-theme-select" }, "\uC0C9\uAC10"),
                    React.createElement("select", { id: "jiji-theme-select", className: "select", value: w.theme, disabled: s.busy, onChange: e => changeWidget(s, dispatch, { theme: e.target.value }) }, Object.entries(preferences_js_1.themeNames).map(([key, label]) => React.createElement("option", { key: key, value: key }, label))),
                    React.createElement("button", { className: "action full", disabled: s.busy, onClick: () => changeWidget(s, dispatch, (0, preferences_js_1.defaultWidget)()) }, "\uC774 \uC704\uC82F \uAE30\uBCF8 \uC124\uC815")),
                React.createElement("div", { className: "hint" }, "\uBCC0\uACBD \uC0AC\uD56D\uC740 \uC989\uC2DC \uBBF8\uB9AC\uBCF4\uAE30\uB429\uB2C8\uB2E4. \uD06C\uAE30\uB97C \uBCC0\uACBD\uD558\uBA74 \uBC30\uCE58 \uD3B8\uC9D1\uC73C\uB85C \uAC04\uACA9\uC744 \uB2E4\uC2DC \uB9DE\uCDB0 \uC8FC\uC138\uC694.")) : s.tab === 'links' ? React.createElement("div", null,
                React.createElement("div", { className: "slot-grid" }, s.draft.links.map((_, i) => React.createElement("button", { key: i, disabled: s.busy, className: s.slot === i ? 'active' : '', onClick: () => dispatch({ type: 'slot', slot: i }) },
                    i + 1,
                    "\uBC88"))),
                React.createElement("div", { className: "section" },
                    React.createElement("div", { className: "section-title" },
                        "\uBC14\uB85C\uAC00\uAE30 ",
                        s.slot + 1),
                    React.createElement("label", { className: "form-label", htmlFor: "jiji-link-label" }, "\uD45C\uC2DC \uC774\uB984"),
                    React.createElement("input", { className: "field", id: "jiji-link-label", maxLength: "20", value: link.label, disabled: s.busy, onChange: e => changeLink(s, dispatch, { label: e.target.value }) }),
                    React.createElement("label", { className: "form-label", htmlFor: "jiji-link-type" }, "\uC885\uB958"),
                    React.createElement("select", { className: "select", id: "jiji-link-type", value: link.type, disabled: s.busy, onChange: e => changeLink(s, dispatch, { type: e.target.value, target: '' }) },
                        React.createElement("option", { value: "app" }, "\uC571 \uC2E4\uD589"),
                        React.createElement("option", { value: "url" }, "\uC6F9\uC0AC\uC774\uD2B8"),
                        React.createElement("option", { value: "folder" }, "\uD3F4\uB354 \uC5F4\uAE30")),
                    React.createElement("label", { className: "form-label", htmlFor: "jiji-link-target" }, link.type === 'app' ? '앱 이름' : link.type === 'url' ? '웹 주소' : '폴더 경로'),
                    React.createElement("input", { className: "field", id: "jiji-link-target", maxLength: "2048", value: link.target, disabled: s.busy, placeholder: link.type === 'app' ? 'Visual Studio Code' : link.type === 'url' ? 'https://example.com' : '~/Documents', onChange: e => changeLink(s, dispatch, { target: e.target.value }) }),
                    React.createElement("button", { className: "action full", disabled: s.busy, onClick: () => changeLink(s, dispatch, (0, preferences_js_1.freshPreferences)().links[s.slot]) }, "\uC774 \uBC14\uB85C\uAC00\uAE30 \uCD08\uAE30\uD654")),
                React.createElement("div", { className: "hint" }, "\uC571 \uC774\uB984\uC740 Finder\uC758 \uC751\uC6A9 \uD504\uB85C\uADF8\uB7A8\uC5D0\uC11C \uD655\uC778\uD558\uC138\uC694. \uB124 \uAC1C\uC758 \uC2AC\uB86F\uC740 \uAE30\uC874 \uC704\uCE58\uB97C \uC720\uC9C0\uD569\uB2C8\uB2E4.")) : s.tab === 'maintenance' ? React.createElement("div", null,
                React.createElement("div", { className: "section" },
                    React.createElement("div", { className: "section-title" }, "\uC131\uB2A5 \uBC0F \uB370\uC774\uD130 \uAD00\uB9AC"),
                    React.createElement("label", { className: "line" },
                        "\uC808\uC804 \uBAA8\uB4DC",
                        React.createElement("input", { type: "checkbox", checked: s.economy, disabled: s.busy, onChange: e => maintenance('economy ' + (e.target.checked ? '1' : '0'), dispatch) })),
                    React.createElement("div", { className: "hint" }, "\uC2DC\uC2A4\uD15C 24\uCD08 \u00B7 \uC74C\uC545 12~30\uCD08 \u00B7 \uB0A0\uC528 30\uBD84. \uD0C0\uC774\uBA38\uC640 \uB2EC\uB825\uC740 \uAE30\uC874 \uC720\uC9C0."),
                    React.createElement("button", { className: "action full", disabled: s.busy, onClick: () => maintenance('export', dispatch) }, "\uC124\uC815 \uBC0F \uAE30\uB85D \uBC31\uC5C5"),
                    React.createElement("button", { className: "action full", disabled: s.busy, onClick: () => maintenance('diagnose', dispatch) }, "\uB85C\uCEEC \uC9C4\uB2E8 \uC2E4\uD589"),
                    React.createElement("button", { className: "action full", disabled: s.busy, onClick: () => (0, uebersicht_1.run)('/usr/bin/open \"$HOME/Library/Application Support/Jiji Desktop/Jiji-backups\"') }, "\uBC31\uC5C5 \uD3F4\uB354 \uC5F4\uAE30"),
                    React.createElement("div", { className: "hint" }, "\uBCF5\uC6D0\uC740 README\uC758 restore.sh\uB97C \uC0AC\uC6A9\uD558\uC138\uC694. \uBC31\uC5C5\uC5D0\uB294 \uAC1C\uC778 \uD560 \uC77C\uACFC \uC9D1\uC911 \uAE30\uB85D\uC774 \uD3EC\uD568\uB420 \uC218 \uC788\uC2B5\uB2C8\uB2E4."))) : s.tab === 'presets' ? React.createElement("div", null,
                React.createElement("div", { className: "section" },
                    React.createElement("div", { className: "section-title" }, "\uC791\uC5C5 \uBAA8\uB4DC \u00B7 \uC800\uC7A5\uB41C \uC124\uC815 \uAE30\uC900"),
                    Object.entries(presets_js_1.modes).map(([id, label]) => React.createElement("div", { className: "line", key: id },
                        React.createElement("span", null,
                            label,
                            " \uBAA8\uB4DC"),
                        React.createElement("span", null,
                            React.createElement("button", { className: "action", disabled: s.busy, onClick: () => applyMode('preset-apply-' + id, dispatch) }, "\uC801\uC6A9"),
                            " ",
                            React.createElement("button", { className: "action", disabled: s.busy, onClick: () => s.confirmPreset === id ? applyMode('preset-save-' + id, dispatch) : dispatch({ type: 'confirmPreset', id }) }, s.confirmPreset === id ? '덮어쓰기 확인' : '저장'))))),
                React.createElement("button", { className: "action full", disabled: s.busy, onClick: () => applyMode('preset-undo', dispatch) }, "\uC804\uD658 \uC9C1\uC804 \uBC30\uCE58 \uBCF5\uC6D0"),
                React.createElement("div", { className: "hint" }, "\uBA3C\uC800 \uC678\uAD00 \uC124\uC815\uC744 \uC800\uC7A5\uD558\uACE0 \uBC30\uCE58 \uD3B8\uC9D1\uC744 \uC644\uB8CC\uD558\uC138\uC694. \uC801\uC6A9 \uC2DC \uBBF8\uC800\uC7A5 \uC678\uAD00 \uBCC0\uACBD\uC740 \uCDE8\uC18C\uB429\uB2C8\uB2E4. \uC77C\uC815, \uD560 \uC77C, \uBC14\uB85C\uAC00\uAE30 \uBC0F \uC9D1\uC911 \uAE30\uB85D\uC740 \uBAA8\uB4DC \uC804\uD658 \uB300\uC0C1\uC5D0\uC11C \uC81C\uC678\uB429\uB2C8\uB2E4.")) : React.createElement("div", null,
                React.createElement("div", { className: "section" },
                    React.createElement("div", { className: "section-title" }, "\uC2A4\uB9C8\uD2B8 \uAC00\uC774\uB4DC"),
                    React.createElement("label", { className: "line" },
                        "\uC815\uB82C\uC120 \uBC0F \uC790\uB3D9 \uC2A4\uB0C5",
                        React.createElement("input", { type: "checkbox", checked: s.draft.snap, disabled: s.busy, onChange: e => update({ ...s.draft, snap: e.target.checked }, dispatch) })),
                    React.createElement("div", { className: "hint" }, "7px \uC774\uB0B4 \uC811\uADFC \uC2DC \uC790\uB3D9 \uC815\uB82C. \uB044\uBA74 \uC790\uC720 \uC774\uB3D9\uB9CC \uC801\uC6A9\uB429\uB2C8\uB2E4.")),
                React.createElement("button", { className: "action full", disabled: s.busy, onClick: () => { close(s, dispatch); (0, layout_jsx_1.setEditMode)(true); } }, "\uBC30\uCE58 \uD3B8\uC9D1 \uC5F4\uAE30 (\uBBF8\uC800\uC7A5 \uBCC0\uACBD \uCDE8\uC18C)"),
                React.createElement("div", { className: "divider" }),
                React.createElement("button", { className: "action full", disabled: s.busy, onClick: () => { close(s, dispatch); (0, layout_jsx_1.setEditMode)(false); } }, "\uBC30\uCE58 \uD3B8\uC9D1 \uC885\uB8CC"),
                React.createElement("button", { className: "action full", disabled: s.busy, onClick: () => syncScreen(dispatch) }, "\uC774 \uD654\uBA74 \uAE30\uC900\uC73C\uB85C \uC704\uCE58 \uB3D9\uAE30\uD654"),
                React.createElement("div", { className: "hint" }, "\uD604\uC7AC \uD654\uBA74\uC5D0 \uBCF4\uC774\uB294 \uC704\uC82F \uC704\uCE58\uB97C \uB2E4\uB978 \uD654\uBA74\uC5D0\uB3C4 \uC801\uC6A9\uD569\uB2C8\uB2E4. \uD654\uBA74\uC774 \uC791\uC73C\uBA74 \uAC00\uC7A5\uC790\uB9AC\uC5D0\uC11C \uC81C\uD55C\uB429\uB2C8\uB2E4. \uBA3C\uC800 \uC678\uAD00 \uC124\uC815\uC744 \uC800\uC7A5\uD574 \uC8FC\uC138\uC694."),
                React.createElement("button", { className: "action full reset", disabled: s.busy, onClick: () => s.confirmReset ? ((0, layout_jsx_1.resetLayout)(), dispatch({ type: 'tab', tab: 'layout' })) : dispatch({ type: 'confirm' }) }, s.confirmReset ? '다시 눌러 전체 위치 초기화' : '전체 위치 초기화'),
                React.createElement("button", { className: "action full", disabled: s.busy, onClick: () => update((0, preferences_js_1.freshPreferences)(), dispatch) }, "\uBAA8\uB4E0 \uC678\uAD00\u00B7\uBC14\uB85C\uAC00\uAE30 \uAE30\uBCF8\uAC12"),
                React.createElement("div", { className: "hint" }, "\uC704\uCE58 \uCD08\uAE30\uD654\uB294 \uC989\uC2DC \uC800\uC7A5\uB429\uB2C8\uB2E4. \uC678\uAD00 \uCD08\uAE30\uD654\uB294 \uC544\uB798 \uC800\uC7A5\uC744 \uB20C\uB7EC\uC57C \uC801\uC6A9\uB429\uB2C8\uB2E4. \uC77C\uC815, \uD560 \uC77C, \uC9D1\uC911 \uAE30\uB85D\uC740 \uC0AD\uC81C\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.")),
            s.error ? React.createElement("div", { className: "error", role: "alert" }, s.error) : null,
            React.createElement("div", { className: "footer" },
                React.createElement("button", { className: "action", disabled: s.busy, onClick: () => close(s, dispatch) }, "\uCDE8\uC18C"),
                React.createElement("button", { className: "action primary", disabled: s.busy, onClick: () => save(s, dispatch) }, s.busy ? '저장 중…' : '설정 저장'))) : null);
};
exports.render = render;

},
"09-system.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = exports.className = exports.command = exports.updateState = exports.initialState = exports.refreshFrequency = void 0;
const performance_js_1 = require("./lib/performance.js");
const uebersicht_1 = require("uebersicht");
const layout_jsx_1 = require("./lib/layout.jsx");
const preferences_js_1 = require("./lib/preferences.js");
const system_data_js_1 = require("./lib/system-data.js");
exports.refreshFrequency = 8000;
let busy = false, lastAt = 0;
exports.initialState = { sample: null, rate: { down: null, up: null }, error: false };
const updateState = (e, s) => e.type === 'sample' ? (s.sample && s.sample.at === e.sample.at && !s.error ? s : { sample: e.sample, rate: (0, system_data_js_1.rates)(s.error ? null : s.sample, e.sample), error: false }) : e.type === 'error' ? { ...s, error: true } : s;
exports.updateState = updateState;
const command = dispatch => {
    if (busy || !(0, preferences_js_1.readPreferences)().widgets.system.visible)
        return;
    if ((0, performance_js_1.economy)() && Date.now() - lastAt < 23000)
        return;
    lastAt = Date.now();
    busy = true;
    return (0, uebersicht_1.run)(performance_js_1.helper + ' system ' + ((0, performance_js_1.economy)() ? '20' : '6')).then(raw => { const s = (0, system_data_js_1.parseSample)(raw); if (s.at === null)
        throw Error('missing sample'); dispatch({ type: 'sample', sample: s }); }).catch(() => dispatch({ type: 'error' })).finally(() => { busy = false; });
};
exports.command = command;
exports.className = `top:max(40px,min(414px,calc(100vh - 300px)));left:32px;width:322px;color:#e9edf5;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;font-size:11px;
 .system-glass{box-sizing:border-box;position:relative;overflow:hidden;border-radius:21px;border:1px solid #b9d1e44d;padding:13px 15px 11px;background:linear-gradient(145deg,#354f68ed,#2a4059ed 58%,#45455fed);box-shadow:0 8px 24px #11234355,inset 0 1px 0 #ffffff25;}
 .sys-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:11px;gap:6px;}.sys-label{color:#b6c8dc;font-size:9px;letter-spacing:1.4px;font-weight:600;}.sys-model{font-size:14px;font-weight:700;color:#f5ece5;margin-top:3px;}.sys-button{border:1px solid #d4e1f52a;color:#dfe8f6;background:#ffffff12;border-radius:8px;font:inherit;padding:5px 7px;cursor:pointer;white-space:nowrap;}.sys-button:hover{background:#ffffff30;}.sys-button:focus-visible{outline:2px solid #e9b7c7;}.sys-metric{display:grid;grid-template-columns:45px 1fr 102px;gap:8px;align-items:center;margin:7px 0;}.sys-name{font-size:10px;color:#d8e2ef;}.sys-track{height:6px;background:#d7e6ff20;border-radius:10px;overflow:hidden;}.sys-fill{height:100%;border-radius:10px;transition:width .4s ease;}.sys-value{text-align:right;font-variant-numeric:tabular-nums;font-size:10px;white-space:nowrap;color:#e7edf8;}.sys-net{border-top:1px solid #d7e6ff23;margin-top:11px;padding-top:9px;}.sys-net-top{display:flex;justify-content:space-between;align-items:center;gap:4px;}.sys-ports{display:flex;gap:5px;margin:7px 0;}.sys-port{background:#ffffff0c;border:1px solid #ffffff16;border-radius:6px;padding:4px 5px;flex:1;font-size:9px;white-space:nowrap;}.sys-port.active{color:#bfdfc6;}.sys-port.off{color:#c5cbd8;}.sys-rates{display:grid;grid-template-columns:1fr 1fr;gap:5px;font-variant-numeric:tabular-nums;}.sys-rate{background:#172b434d;border-radius:8px;padding:7px 8px;white-space:nowrap;color:#e8edf8;font-size:11px;}.sys-rate span{color:#a9c5df;font-size:9px;margin-right:4px;}.sys-foot{font-size:9px;color:#b8c5d7;display:flex;justify-content:space-between;margin-top:8px;gap:5px;}.sys-stale{color:#ffd2af;}
 ${layout_jsx_1.layoutCSS}`;
const layout = (0, layout_jsx_1.makeLayout)('system', '시스템 모니터');
const Metric = ({ name, n, color, detail }) => React.createElement("div", { className: "sys-metric" },
    React.createElement("div", { className: "sys-name" }, name),
    React.createElement("div", { className: "sys-track" },
        React.createElement("div", { className: "sys-fill", style: { width: (n === null ? 0 : Math.max(0, Math.min(100, n))) + '%', background: color } })),
    React.createElement("div", { className: "sys-value" }, detail || (0, system_data_js_1.percent)(n)));
const Port = ({ name, status }) => React.createElement("div", { className: 'sys-port ' + (status === '연결' ? 'active' : 'off') },
    status === '연결' ? '●' : '○',
    " ",
    name,
    " \u00B7 ",
    status);
const powerText = { charging: '충전 중', ac: '전원 연결', battery: '배터리 사용', unknown: '' };
const openMonitor = () => (0, uebersicht_1.run)('/usr/bin/open -a "Activity Monitor"').catch(() => { });
const render = (state) => {
    const s = state.sample || (0, system_data_js_1.parseSample)(''), r = state.rate || { down: null, up: null };
    const primary = s.interfaces.find(x => x.dev === s.route), routeName = primary ? (primary.kind === 'wifi' ? 'Wi-Fi' : '유선 LAN') + ' · ' + s.route : s.route ? (/^utun/.test(s.route) ? '터널 · ' : '') + s.route : '경로 없음';
    const memDetail = s.mem === null ? '—' : (0, system_data_js_1.percent)(s.mem) + ' · ' + (0, system_data_js_1.gb)(s.memUsed);
    const diskDetail = s.disk === null ? '—' : (0, system_data_js_1.percent)(s.disk) + ' · ' + (0, system_data_js_1.gb)(s.diskFree) + ' 여유';
    return React.createElement(layout_jsx_1.Movable, { layout: layout },
        React.createElement("div", { className: "system-glass" },
            React.createElement("div", { className: "sys-head" },
                React.createElement("div", null,
                    React.createElement("div", { className: "sys-label" }, "JIJI \u00B7 SYSTEM MONITOR"),
                    React.createElement("div", { className: "sys-model" }, s.model || 'Mac 시스템')),
                React.createElement("button", { className: "sys-button", onClick: openMonitor, title: "\uD65C\uC131 \uC0C1\uD0DC \uBCF4\uAE30 \uC5F4\uAE30" }, "\uD65C\uC131 \uC0C1\uD0DC \u2197")),
            React.createElement(Metric, { name: "CPU", n: s.cpu, color: "#a9c5e0" }),
            React.createElement(Metric, { name: "GPU", n: s.gpu, color: "#c0b0e0", detail: s.gpu === null ? '측정 불가' : (0, system_data_js_1.percent)(s.gpu) }),
            React.createElement(Metric, { name: "\uBA54\uBAA8\uB9AC", n: s.mem, color: "#c4b6e0", detail: memDetail }),
            React.createElement(Metric, { name: "\uBC30\uD130\uB9AC", n: s.battery, color: "#b6d8b9", detail: s.battery === null ? '—' : (0, system_data_js_1.percent)(s.battery) + (powerText[s.power] ? ' · ' + powerText[s.power] : '') }),
            React.createElement(Metric, { name: "\uC800\uC7A5\uACF5\uAC04", n: s.disk, color: "#debba9", detail: diskDetail }),
            React.createElement("div", { className: "sys-net" },
                React.createElement("div", { className: "sys-net-top" },
                    React.createElement("b", null, "\uB124\uD2B8\uC6CC\uD06C"),
                    React.createElement("span", { title: "\uAE30\uBCF8 \uACBD\uB85C \u00B7 \uC778\uD130\uB137 \uC811\uC18D \uC131\uACF5 \uC5EC\uBD80\uC640\uB294 \uB2E4\uB984" }, state.sample ? routeName : '확인 중…')),
                React.createElement("div", { className: "sys-ports" },
                    React.createElement(Port, { name: "Wi-Fi", status: state.sample ? (0, system_data_js_1.netKind)(s, 'wifi') : '확인 중' }),
                    React.createElement(Port, { name: "LAN", status: state.sample ? (0, system_data_js_1.netKind)(s, 'lan') : '확인 중' })),
                React.createElement("div", { className: "sys-rates" },
                    React.createElement("div", { className: "sys-rate" },
                        React.createElement("span", null, "\u2193 \uC218\uC2E0"),
                        (0, system_data_js_1.rateText)(r.down)),
                    React.createElement("div", { className: "sys-rate" },
                        React.createElement("span", null, "\u2191 \uC1A1\uC2E0"),
                        (0, system_data_js_1.rateText)(r.up)))),
            React.createElement("div", { className: "sys-foot" },
                React.createElement("span", { title: "\uBA54\uBAA8\uB9AC\uB294 \uADFC\uC0AC\uCE58, \uC800\uC7A5\uACF5\uAC04\uC740 \uB370\uC774\uD130 \uBCFC\uB968 \uC0AC\uC6A9\uB7C9" }, (0, performance_js_1.economy)() ? '24초 갱신 · 절전' : '8초 갱신 · 로컬 측정'),
                React.createElement("span", { className: state.error ? 'sys-stale' : '' }, state.error ? '측정 실패 · 이전 값' : !state.sample ? '측정 중…' : s.at ? new Date(s.at * 1000).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—'))));
};
exports.render = render;

},
"10-music.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = exports.className = exports.command = exports.updateState = exports.initialState = exports.refreshFrequency = void 0;
const performance_js_1 = require("./lib/performance.js");
const companion_data_js_1 = require("./lib/companion-data.js");
const uebersicht_1 = require("uebersicht");
const layout_jsx_1 = require("./lib/layout.jsx");
const preferences_js_1 = require("./lib/preferences.js");
const music_data_js_1 = require("./lib/music-data.js");
const base = '"$HOME/Library/Application Support/Jiji Desktop/widgets/Jiji.widget/lib/';
const query = '/usr/bin/osascript -l JavaScript ' + base + 'music-query.js.txt"';
const cover = '/bin/bash ' + base + 'music-cover.sh"';
let polling = false, acting = false, coverBusy = false, coverKey = '', coverRetry = 0;
let mode = 'auto', last = '', lastPoll = 0, playing = false;
exports.refreshFrequency = 3000;
exports.initialState = { sample: null, mode: 'auto', last: '', art: null, error: '', controlError: '', busy: false, broken: '' };
const updateState = (e, s) => {
    switch (e.type) {
        case 'sample': {
            const p = (0, music_data_js_1.choosePlayer)(e.sample, s.mode, s.last);
            return { ...s, sample: e.sample, last: (0, music_data_js_1.hasTrack)(p) ? p.source : s.last, error: '' };
        }
        case 'mode': return { ...s, mode: e.mode, controlError: '' };
        case 'art': return { ...s, art: { key: e.key, url: e.url }, broken: '' };
        case 'broken': return { ...s, broken: e.url };
        case 'busy': return { ...s, busy: e.value, controlError: '' };
        case 'controlError': return { ...s, busy: false, controlError: '음악 제어 실패 · 자동화 권한을 확인하세요.' };
        case 'error': return { ...s, error: '재생 정보 조회 실패' };
        default: return s;
    }
};
exports.updateState = updateState;
const requestCover = (p, dispatch) => {
    if (!(0, music_data_js_1.hasTrack)(p) || p.source !== 'music' || !(/^[A-Za-z0-9_-]{1,128}$/.test(p.id)) || coverBusy)
        return;
    if (coverKey === p.key && Date.now() < coverRetry)
        return;
    coverBusy = true;
    coverKey = p.key;
    coverRetry = Date.now() + 60000;
    (0, uebersicht_1.run)(cover + " '" + p.id + "'").then(raw => { const url = (0, music_data_js_1.coverData)(raw); if (url)
        coverRetry = Infinity; dispatch({ type: 'art', key: p.key, url }); }).catch(() => { }).finally(() => { coverBusy = false; });
};
const poll = async (dispatch, force = false) => {
    if (polling || acting || !(0, preferences_js_1.readPreferences)().widgets.music.visible)
        return;
    const interval = playing ? ((0, performance_js_1.economy)() ? 12000 : 3000) : ((0, performance_js_1.economy)() ? 30000 : 15000);
    if (!force && Date.now() - lastPoll < interval)
        return;
    lastPoll = Date.now();
    polling = true;
    try {
        const sample = (0, music_data_js_1.normalizeSample)(await (0, uebersicht_1.run)(query));
        playing = sample.players.some(p => p.status === 'playing');
        (0, companion_data_js_1.publishSignal)('music', { active: playing, at: Date.now() });
        const p = (0, music_data_js_1.choosePlayer)(sample, mode, last);
        if ((0, music_data_js_1.hasTrack)(p))
            last = p.source;
        dispatch({ type: 'sample', sample });
        requestCover(p, dispatch);
    }
    catch (e) {
        (0, companion_data_js_1.publishSignal)('music', null);
        dispatch({ type: 'error' });
    }
    finally {
        polling = false;
    }
};
const command = dispatch => poll(dispatch);
exports.command = command;
const control = async (p, action, dispatch) => {
    if (!(0, music_data_js_1.hasTrack)(p) || acting || !music_data_js_1.sources.includes(p.source) || !['playpause', 'next', 'previous'].includes(action))
        return;
    acting = true;
    dispatch({ type: 'busy', value: true });
    try {
        await (0, uebersicht_1.run)(query + ' control ' + p.source + ' ' + action);
        dispatch({ type: 'busy', value: false });
    }
    catch (e) {
        dispatch({ type: 'controlError' });
    }
    finally {
        acting = false;
    }
    await poll(dispatch, true);
};
const setMode = (v, dispatch) => { mode = v; dispatch({ type: 'mode', mode: v }); poll(dispatch, true); };
const openPlayer = (p, selected) => (0, uebersicht_1.run)('/usr/bin/open -a ' + ((p && p.source === 'spotify') || (!p && selected === 'spotify') ? 'Spotify' : 'Music')).catch(() => { });
const layout = (0, layout_jsx_1.makeLayout)('music', '음악 플레이어');
const Glyph = ({ kind }) => React.createElement("svg", { viewBox: "0 0 24 24", width: "19", height: "19", fill: "currentColor", "aria-hidden": "true" }, kind === 'play' ? React.createElement("path", { d: "M8 4.5v15l12-7.5z" }) : kind === 'pause' ? React.createElement("g", null,
    React.createElement("rect", { x: "6", y: "5", width: "4", height: "14", rx: "1" }),
    React.createElement("rect", { x: "14", y: "5", width: "4", height: "14", rx: "1" })) : kind === 'previous' ? React.createElement("g", null,
    React.createElement("rect", { x: "5", y: "5", width: "2.5", height: "14", rx: "1" }),
    React.createElement("path", { d: "M19 5L8 12l11 7z" })) : React.createElement("g", null,
    React.createElement("rect", { x: "17", y: "5", width: "2.5", height: "14", rx: "1" }),
    React.createElement("path", { d: "M5 5l11 7-11 7z" })));
exports.className = `left:374px;top:max(40px,min(414px,calc(100vh - 235px)));width:322px;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;color:#fff1f5;font-size:11px;
 .music-card{position:relative;box-sizing:border-box;overflow:hidden;padding:13px 15px 10px;border-radius:21px;border:1px solid #dbc4df77;background:linear-gradient(145deg,#5a648fee,#80739bed 57%,#a7839eed);box-shadow:0 8px 24px #14234355,inset 0 1px 0 #ffffff35;}.music-head{display:flex;align-items:center;justify-content:space-between;gap:5px;margin-bottom:10px;}.music-kicker{font-size:9px;letter-spacing:1.5px;color:#efe0ef;font-weight:650;}.music-select{font:inherit;font-size:10px;color:#fff1f5;background:#2c3e6b60;border:1px solid #ffffff30;border-radius:7px;padding:4px;max-width:100px;}.music-select option{color:#24233b;background:#efe4f0;}.music-track{display:flex;align-items:center;gap:12px;}.music-art{width:76px;height:76px;border-radius:12px;flex:none;overflow:hidden;background:linear-gradient(145deg,#233957,#b48caa);box-shadow:0 3px 10px #24305270,inset 0 1px 0 #fff4;display:flex;align-items:center;justify-content:center;}.music-art img{width:100%;height:100%;object-fit:cover;}.music-meta{min-width:0;flex:1;}.music-source{color:#f6cfbe;font-size:9px;font-weight:600;margin-bottom:4px;}.music-title{font-size:15px;line-height:1.3;font-weight:700;color:#fff5ef;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.music-sub{font-size:11px;margin-top:4px;color:#eee5f1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.music-bar{height:4px;background:#ffffff25;border-radius:10px;margin-top:11px;overflow:hidden;}.music-fill{background:#f4ced0;height:100%;border-radius:10px;transition:width .25s ease;}.music-times{display:flex;justify-content:space-between;font-size:9px;color:#eee1ee;margin-top:4px;font-variant-numeric:tabular-nums;}.music-controls{display:flex;align-items:center;justify-content:center;gap:18px;margin:8px 0 4px;}.music-btn{font:inherit;display:flex;align-items:center;justify-content:center;border:1px solid #ffffff20;color:#fff2f4;background:#ffffff0f;width:30px;height:30px;border-radius:50%;cursor:pointer;padding:0;}.music-btn.main{width:37px;height:37px;background:#f0d1d7;color:#5e4a6c;border-color:#ffffff50;box-shadow:0 2px 7px #28365c40;}.music-btn:hover:not(:disabled){background:#ffffff40;}.music-btn.main:hover:not(:disabled){background:#ffe7e8;}.music-btn:disabled{opacity:.35;cursor:default;}.music-btn:focus-visible,.music-open:focus-visible,.music-select:focus-visible{outline:2px solid #ffe4bc;}.music-foot{display:flex;justify-content:space-between;align-items:center;gap:5px;color:#e9dceb;font-size:9px;}.music-open{background:none;border:0;color:#fff0e8;font:inherit;cursor:pointer;padding:4px 0;}.music-error{font-size:10px;color:#ffe0b9;line-height:1.4;margin-top:5px;} ${layout_jsx_1.layoutCSS}`;
const Fallback = () => React.createElement("svg", { viewBox: "0 0 76 76", width: "76", height: "76" },
    React.createElement("circle", { cx: "38", cy: "38", r: "27", fill: "#25354f", stroke: "#b5a3c0", strokeWidth: ".6" }),
    React.createElement("circle", { cx: "38", cy: "38", r: "21", fill: "none", stroke: "#8890b2", strokeWidth: ".6" }),
    React.createElement("circle", { cx: "38", cy: "38", r: "16", fill: "none", stroke: "#8890b2", strokeWidth: ".6" }),
    React.createElement("circle", { cx: "38", cy: "38", r: "8", fill: "#dcb1be" }),
    React.createElement("circle", { cx: "38", cy: "38", r: "2", fill: "#283851" }),
    React.createElement("path", { d: "M55 11l1.6 4.4L61 17l-4.4 1.6L55 23l-1.6-4.4L49 17l4.4-1.6z", fill: "#f8d6ac" }));
const render = (s, dispatch) => {
    const p = (0, music_data_js_1.choosePlayer)(s.sample, s.mode, s.last), active = (0, music_data_js_1.hasTrack)(p), pct = active ? (0, music_data_js_1.progress)(p) : null;
    const url = active ? (p.source === 'spotify' ? p.artwork : s.art && s.art.key === p.key ? s.art.url : '') : '';
    const usable = url && s.broken !== url;
    const status = s.error ? '연결 확인' : !s.sample ? '연결 중…' : active ? (p.status === 'playing' ? '재생 중' : '일시정지') : p && p.status === 'error' ? '자동화 권한 확인' : '재생 대기 중';
    return React.createElement(layout_jsx_1.Movable, { layout: layout },
        React.createElement("div", { className: "music-card" },
            React.createElement("div", { className: "music-head" },
                React.createElement("div", { className: "music-kicker" }, "JIJI \u00B7 NOW PLAYING"),
                React.createElement("select", { className: "music-select", "aria-label": "\uC74C\uC545 \uC571 \uC120\uD0DD", value: s.mode, onChange: e => setMode(e.target.value, dispatch) },
                    React.createElement("option", { value: "auto" }, "\uC790\uB3D9 \uC120\uD0DD"),
                    React.createElement("option", { value: "music" }, "Apple Music"),
                    React.createElement("option", { value: "spotify" }, "Spotify"))),
            React.createElement("div", { className: "music-track" },
                React.createElement("div", { className: "music-art" }, usable ? React.createElement("img", { src: url, alt: "\uC568\uBC94 \uCEE4\uBC84", referrerPolicy: "no-referrer", onError: () => dispatch({ type: 'broken', url }) }) : React.createElement(Fallback, null)),
                React.createElement("div", { className: "music-meta" },
                    React.createElement("div", { className: "music-source" },
                        p ? music_data_js_1.sourceNames[p.source] : 'Apple Music · Spotify',
                        " \u00B7 ",
                        status),
                    React.createElement("div", { className: "music-title", title: active ? p.title : '' }, active ? p.title : '음악과 함께 쉬어가기'),
                    React.createElement("div", { className: "music-sub", title: active ? p.artist : '' }, active ? p.artist || '아티스트 정보 없음' : '음악 앱에서 곡을 재생하세요'),
                    active && p.album ? React.createElement("div", { className: "music-sub", title: p.album }, p.album) : null)),
            React.createElement("div", { className: "music-bar", role: "progressbar", "aria-label": "\uC7AC\uC0DD \uC9C4\uD589", "aria-valuenow": pct === null ? undefined : Math.round(pct) },
                React.createElement("div", { className: "music-fill", style: { width: (pct === null ? 0 : pct) + '%' } })),
            React.createElement("div", { className: "music-times" },
                React.createElement("span", null, active ? (0, music_data_js_1.timeText)(p.position) : '—'),
                React.createElement("span", null, active ? (0, music_data_js_1.timeText)(p.duration) : '—')),
            React.createElement("div", { className: "music-controls" }, [['previous', 'previous', '이전곡'], ['playpause', active && p.status === 'playing' ? 'pause' : 'play', '재생 / 일시정지'], ['next', 'next', '다음곡']].map(([action, kind, label]) => React.createElement("button", { key: action, type: "button", className: 'music-btn ' + (action === 'playpause' ? 'main' : ''), title: label, "aria-label": label, disabled: !active || s.busy || !!s.error, onClick: () => control(p, action, dispatch) },
                React.createElement(Glyph, { kind: kind })))),
            React.createElement("div", { className: "music-foot" },
                React.createElement("span", null, (0, performance_js_1.economy)() ? '12~30초 갱신 · 절전' : '3~15초 갱신 · 로컬'),
                React.createElement("button", { type: "button", className: "music-open", onClick: () => openPlayer(p, s.mode) }, "\uC74C\uC545 \uC571 \uC5F4\uAE30 \u2197")),
            s.error || s.controlError || p && p.status === 'error' ? React.createElement("div", { className: "music-error" }, s.controlError || s.error || '시스템 설정 → 개인정보 보호 및 보안 → 자동화 확인') : null));
};
exports.render = render;

},
"11-companion.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.render = exports.className = exports.updateState = exports.command = exports.initialState = exports.refreshFrequency = void 0;
const layout_jsx_1 = require("./lib/layout.jsx");
const companion_data_js_1 = require("./lib/companion-data.js");
const layout = (0, layout_jsx_1.makeLayout)('companion', '지지의 하루');
exports.refreshFrequency = 3000;
exports.initialState = { ctx: { period: 'evening', season: 'winter', weather: 'unknown', mood: 'idle', theme: 'original' }, tap: 0, now: 0 };
const command = dispatch => { const now = Date.now(), ctx = (0, companion_data_js_1.liveContext)(now); (0, companion_data_js_1.notifyTheme)(ctx.theme); dispatch({ type: 'tick', ctx, now }); };
exports.command = command;
const updateState = (e, s) => e.type === 'tick' ? { ...s, ctx: e.ctx, now: e.now } : e.type === 'tap' ? { ...s, tap: Date.now(), now: Date.now() } : s;
exports.updateState = updateState;
const labels = { focus: ['함께 집중하는 중', '지지도 조용히 기다리고 있어요.'], music: ['음악을 듣는 지지', '좋아하는 노래와 함께하는 시간.'], rain: ['비 오는 날', '빗소리를 들으며 창밖을 바라봐요.'], snow: ['눈 오는 날', '따뜻한 방에서 눈을 구경해요.'], sleep: ['잘 자, 지지', '오늘도 수고했어요.'], morning: ['좋은 아침!', '새로운 배달을 준비해 볼까요?'], idle: ['지지의 작은 휴식', '오늘도 천천히, 우리만의 속도로.'] };
const seasonName = { winter: '겨울', spring: '봄', summer: '여름', autumn: '가을' };
const timeName = { night: '밤', morning: '아침', day: '낮', evening: '저녁' };
exports.className = `left:max(24px,calc(50vw - 142px));top:46px;width:284px;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;color:#fff1f5;font-size:11px;
 .pet{position:relative;box-sizing:border-box;overflow:hidden;border:1px solid #ecd9ee65;border-radius:21px;background:linear-gradient(150deg,#445b87f2,#82799fee 65%,#bf8fa9ee);box-shadow:0 8px 24px #182b494d,inset 0 1px 0 #ffffff4d;transition:background .6s;}.pet[data-period=morning]{background:linear-gradient(145deg,#7396b4,#f1baa5);}.pet[data-period=day]{background:linear-gradient(145deg,#5a8aa1,#9bb3a0);}.pet[data-period=night]{background:linear-gradient(145deg,#24375d,#61577f);}.pet[data-mood=rain],.pet[data-mood=snow]{background:linear-gradient(145deg,#354d73,#8795ad);}.pet-head{position:absolute;top:11px;left:13px;right:13px;display:flex;justify-content:space-between;z-index:2;font-size:9px;letter-spacing:1px;color:#fff0f1;}.pet-scene{display:block;width:100%;height:153px;}.pet-footer{position:relative;padding:0 13px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;}.pet-title{font-size:14px;font-weight:700;letter-spacing:-.3px;}.pet-sub{font-size:10px;color:#fff0f1;margin-top:3px;}.pet-button{background:#ffffff24;border:1px solid #fff4;border-radius:10px;color:#fff4f4;font:inherit;padding:7px;cursor:pointer;white-space:nowrap;}.pet-button:hover{background:#ffffff45;}.cat-body,.cat-head,.cat-tail{transform-box:fill-box;transform-origin:center bottom;}.cat-body{animation:pet-breathe 4s ease-in-out infinite;}.cat-tail{transform-origin:left bottom;animation:pet-tail 5s ease-in-out infinite;}.cat-head{animation:pet-head 7s ease-in-out infinite;}.eye{transform-box:fill-box;transform-origin:center;animation:pet-blink 6.2s infinite;}.pet[data-mood=music] .cat-head{animation:pet-nod .7s ease-in-out infinite;}.pet[data-mood=sleep] .eye{transform:scaleY(.12);animation:none;}.pet[data-mood=focus] .cat-head{animation:none;}.pet[data-mood=focus] .cat-tail{animation-duration:12s;}.steam,.note,.zzz,.heart{transform-box:fill-box;transform-origin:center;animation:pet-float 2.8s ease-in-out infinite;}.drop{animation:pet-rain .9s linear infinite;}.flake{animation:pet-snow 4s linear infinite;}.star{animation:pet-star 3s ease-in-out infinite;}.pet[data-mood=sleep] .cat-head{transform:rotate(8deg);animation:none;}.jiji-movable[aria-hidden=true] .pet *{animation-play-state:paused!important;}@keyframes pet-breathe{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.035)}}@keyframes pet-tail{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(8deg)}}@keyframes pet-head{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}@keyframes pet-nod{0%,100%{transform:rotate(-5deg) translateY(0)}50%{transform:rotate(5deg) translateY(2px)}}@keyframes pet-blink{0%,42%,46%,83%,87%,100%{transform:scaleY(1)}44%,85%{transform:scaleY(.08)}}@keyframes pet-float{0%,100%{transform:translateY(2px);opacity:.5}50%{transform:translateY(-5px);opacity:1}}@keyframes pet-rain{from{transform:translate(5px,-18px);opacity:0}30%{opacity:.7}to{transform:translate(-5px,22px);opacity:0}}@keyframes pet-snow{from{transform:translateY(-10px);opacity:0}25%,75%{opacity:.8}to{transform:translateY(36px);opacity:0}}@keyframes pet-star{50%{opacity:.3}}@media(prefers-reduced-motion:reduce){.pet *{animation:none!important;transition:none!important;}} ${layout_jsx_1.layoutCSS}`;
const Scene = ({ ctx, tapped }) => {
    const mood = ctx.mood, night = ctx.period === 'night', rain = ctx.weather === 'rain', snow = ctx.weather === 'snow';
    return React.createElement("svg", { className: "pet-scene", viewBox: "0 0 284 153", "aria-label": "\uBD89\uC740 \uB9AC\uBCF8\uC744 \uD55C \uAC80\uC740 \uACE0\uC591\uC774 \uC9C0\uC9C0" },
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "j4-hill", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { stopColor: "#52706e" }),
                React.createElement("stop", { offset: "1", stopColor: "#233c50" })),
            React.createElement("radialGradient", { id: "j4-fur", cx: ".3", cy: ".25", r: ".8" },
                React.createElement("stop", { stopColor: "#45475d" }),
                React.createElement("stop", { offset: ".7", stopColor: "#202332" }),
                React.createElement("stop", { offset: "1", stopColor: "#111825" })),
            React.createElement("linearGradient", { id: "j4-bow" },
                React.createElement("stop", { stopColor: "#e97d86" }),
                React.createElement("stop", { offset: "1", stopColor: "#8a344f" })),
            React.createElement("radialGradient", { id: "j4-sun" },
                React.createElement("stop", { stopColor: "#fff1d1" }),
                React.createElement("stop", { offset: "1", stopColor: "#f0a9b1" }))),
        night ? React.createElement("g", null,
            React.createElement("path", { d: "M220 28a23 23 0 1 0 28 29a20 20 0 0 1-28-29", fill: "#ffe5bc", opacity: ".9" }),
            Array.from({ length: 19 }, (_, i) => React.createElement("circle", { key: i, className: "star", cx: 12 + (i * 47) % 255, cy: 29 + (i * 19) % 59, r: i % 3 === 0 ? 1.5 : .7, fill: "#fff0d6", style: { animationDelay: (i % 5) * .5 + 's' } }))) : React.createElement("circle", { cx: "218", cy: "58", r: "30", fill: "url(#j4-sun)", opacity: ".9" }),
        React.createElement("path", { d: "M0 88Q25 62 55 81Q87 50 120 83Q145 72 171 91Q219 64 284 89V153H0Z", fill: "#bcc0cc", opacity: ".26" }),
        React.createElement("path", { d: "M0 111Q70 86 135 112Q210 87 284 113V153H0Z", fill: "url(#j4-hill)" }),
        React.createElement("g", { fill: "#273c59" },
            React.createElement("path", { d: "M191 125v-17l12-9 12 9v17h6v-26l9-7 9 7v26h7v-34h5V78l6-11 6 11v13h5v34h16v28h-93z" })),
        React.createElement("g", { fill: "#f9c88e" },
            React.createElement("rect", { x: "201", y: "112", width: "4", height: "6" }),
            React.createElement("rect", { x: "228", y: "104", width: "4", height: "6" }),
            React.createElement("rect", { x: "255", y: "97", width: "4", height: "7" }),
            React.createElement("circle", { cx: "257", cy: "85", r: "3" })),
        Array.from({ length: 13 }, (_, i) => React.createElement("g", { key: i, transform: `translate(${8 + i * 19} ${132 + (i * 7) % 13})` },
            React.createElement("path", { d: "M0 0l-2-5M0 0l4-7", stroke: "#a6bfa1", strokeWidth: ".8" }),
            i % 2 === 0 ? React.createElement("circle", { cx: "0", cy: "-6", r: "1.6", fill: "#f6e4d4" }) : null)),
        React.createElement("ellipse", { cx: "117", cy: "139", rx: "52", ry: "6", fill: "#172b3d", opacity: ".35" }),
        React.createElement("path", { className: "cat-tail", d: "M132 130q38 5 37-18q-1-12-13-10", fill: "none", stroke: "#232839", strokeWidth: "10", strokeLinecap: "round" }),
        React.createElement("g", { className: "cat-body" },
            React.createElement("path", { d: "M100 92q-14 21-12 38q5 15 27 12q26 0 27-16q-1-19-14-36Z", fill: "url(#j4-fur)", stroke: "#171b2b", strokeWidth: "1.2" }),
            React.createElement("ellipse", { cx: "103", cy: "138", rx: "10", ry: "4", fill: "#24293a" }),
            React.createElement("ellipse", { cx: "128", cy: "138", rx: "10", ry: "4", fill: "#24293a" })),
        React.createElement("g", { className: "cat-head" },
            React.createElement("path", { d: "M86 72L82 37Q83 32 87 37L106 57Q116 54 126 57L146 35Q149 33 149 40L145 73Q152 88 140 98Q128 107 115 106Q98 107 87 98Q76 88 86 72Z", fill: "url(#j4-fur)", stroke: "#171b2b", strokeWidth: "1.4" }),
            React.createElement("path", { d: "M87 43L101 59L90 65Z M144 42L131 59L143 65Z", fill: "#b77992", opacity: ".65" }),
            React.createElement("path", { d: "M87 73Q81 83 87 90M89 43L87 63", stroke: "#a6a2b8", opacity: ".33", fill: "none", strokeWidth: "1.3", strokeLinecap: "round" }),
            React.createElement("g", { className: "eye" },
                React.createElement("ellipse", { cx: "103", cy: "79", rx: "9", ry: "13", fill: "#fff3dc" }),
                React.createElement("ellipse", { cx: "130", cy: "79", rx: "9", ry: "13", fill: "#fff3dc" }),
                React.createElement("ellipse", { cx: "105", cy: "80", rx: "3.5", ry: "8", fill: "#1d2130" }),
                React.createElement("ellipse", { cx: "128", cy: "80", rx: "3.5", ry: "8", fill: "#1d2130" })),
            React.createElement("path", { d: "M113 91q4-2 8 0l-4 4Z", fill: "#d694a1" }),
            React.createElement("path", { d: "M117 95q-2 4-5 3m5-3q2 4 5 3", fill: "none", stroke: "#a98a99", strokeWidth: ".9", strokeLinecap: "round" }),
            React.createElement("path", { d: "M92 91L74 87M92 95L74 96M139 91l18-4m-18 8l18 1", stroke: "#a9a7b7", strokeWidth: ".9", strokeLinecap: "round" })),
        React.createElement("g", { fill: "url(#j4-bow)", stroke: "#7d354d", strokeWidth: ".7" },
            React.createElement("path", { d: "M115 106Q104 98 98 101L100 116Q108 116 116 110Q125 118 134 116L135 101Q127 99 117 106Z" }),
            React.createElement("rect", { x: "112", y: "104", width: "8", height: "8", rx: "3" })),
        mood === 'focus' ? React.createElement("g", null,
            React.createElement("path", { d: "M76 126q13-5 27 1l13 5 13-5q14-5 27-1v14q-22-4-40 5q-18-9-40-5Z", fill: "#f3d8ae", stroke: "#ad8874" }),
            React.createElement("path", { d: "M116 132v13M82 130l23 4m-23 0l23 4m21-4l23-4m-23 8l23-4", stroke: "#b79a85", strokeWidth: ".8" })) : mood === 'music' ? React.createElement("g", { className: "note", fill: "#f9d5d6" },
            React.createElement("text", { x: "163", y: "66", fontSize: "19" }, "\u266A"),
            React.createElement("text", { x: "72", y: "52", fontSize: "14" }, "\u266B")) : mood === 'sleep' ? React.createElement("g", { className: "zzz", fill: "#f8dfc8", fontSize: "12" },
            React.createElement("text", { x: "154", y: "56" }, "z Z")) : React.createElement("g", null,
            React.createElement("path", { d: "M105 122h22v12q-11 10-22 0z", fill: "#f3d8ce", stroke: "#d4aaa8" }),
            React.createElement("path", { d: "M127 124q12-2 8 7q-2 4-8 3", stroke: "#e9c0b9", strokeWidth: "3", fill: "none" }),
            React.createElement("path", { className: "steam", d: "M111 118q-5-4 0-8q5-5 0-9M120 118q-4-4 0-7", stroke: "#fff2df", strokeWidth: "1.5", fill: "none", strokeLinecap: "round" })),
        rain ? Array.from({ length: 18 }, (_, i) => React.createElement("path", { key: i, className: "drop", d: `M${(i * 31) % 284} ${30 + (i * 17) % 80}l-5 12`, stroke: "#d9ebff", strokeWidth: "1", opacity: ".6", style: { animationDelay: -(i % 7) * .13 + 's' } })) : null,
        snow ? Array.from({ length: 16 }, (_, i) => React.createElement("circle", { key: i, className: "flake", cx: (i * 37) % 284, cy: 30 + (i * 17) % 78, r: i % 3 === 0 ? 1.9 : 1, fill: "#fff5e9", style: { animationDelay: -(i % 8) * .5 + 's' } })) : null,
        tapped ? React.createElement("g", { className: "heart", fill: "#f9b2c7" },
            React.createElement("path", { d: "M165 40q-9-10-14-2q-4 7 14 17q18-10 14-17q-5-8-14 2z" })) : null);
};
const render = (s, dispatch) => { const c = s.ctx, l = labels[c.mood] || labels.idle, tapped = s.tap > 0 && s.now - s.tap < 5000; return React.createElement(layout_jsx_1.Movable, { layout: layout },
    React.createElement("div", { className: "pet", "data-period": c.period, "data-mood": c.mood },
        React.createElement("div", { className: "pet-head" },
            React.createElement("span", null, "JIJI \u00B7 LITTLE COMPANION"),
            React.createElement("span", null,
                seasonName[c.season],
                " \u00B7 ",
                timeName[c.period])),
        React.createElement(Scene, { ctx: c, tapped: tapped }),
        React.createElement("div", { className: "pet-footer" },
            React.createElement("div", null,
                React.createElement("div", { className: "pet-title" }, tapped ? '지지가 인사해요 ♥' : l[0]),
                React.createElement("div", { className: "pet-sub" }, l[1])),
            React.createElement("button", { className: "pet-button", title: "\uC9C0\uC9C0\uC5D0\uAC8C \uC778\uC0AC\uD558\uAE30", onClick: () => dispatch({ type: 'tap' }) }, "\uC778\uC0AC\uD558\uAE30")))); };
exports.render = render;

},
"lib/companion-data.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notifyTheme = exports.currentTheme = exports.liveContext = exports.contextAt = exports.weatherKind = exports.readSignal = exports.publishSignal = exports.themeEvent = void 0;
// Shared, ephemeral signals in the Übersicht desktop page. No external requests.
exports.themeEvent = 'jiji-auto-theme-v040';
const attr = k => 'data-jiji-signal-' + k;
const publishSignal = (k, value) => { if (!['weather', 'focus', 'music'].includes(k))
    return; try {
    if (value === null)
        document.documentElement.removeAttribute(attr(k));
    else
        document.documentElement.setAttribute(attr(k), JSON.stringify(value));
}
catch (e) { } };
exports.publishSignal = publishSignal;
const readSignal = k => { try {
    return JSON.parse(document.documentElement.getAttribute(attr(k)) || 'null');
}
catch (e) {
    return null;
} };
exports.readSignal = readSignal;
const fresh = (s, now, max) => s && Number.isFinite(s.at) && now >= s.at && now - s.at <= max;
const weatherKind = code => !Number.isInteger(code) ? 'unknown' : ([71, 73, 75, 77, 85, 86].includes(code) ? 'snow' : ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code) ? 'rain' : ([45, 48, 2, 3].includes(code) ? 'cloud' : 'clear')));
exports.weatherKind = weatherKind;
const contextAt = (now, signals) => {
    const d = new Date(now), h = d.getHours(), season = d.getMonth() < 2 || d.getMonth() === 11 ? 'winter' : d.getMonth() < 5 ? 'spring' : d.getMonth() < 8 ? 'summer' : 'autumn';
    const period = h < 6 || h >= 21 ? 'night' : h < 10 ? 'morning' : h < 17 ? 'day' : 'evening';
    const weather = fresh(signals.weather, now, 45 * 60000) ? (0, exports.weatherKind)(signals.weather.code) : 'unknown';
    const focus = !!(fresh(signals.focus, now, 10000) && signals.focus.active === true), music = !!(fresh(signals.music, now, 45000) && signals.music.active === true);
    const mood = focus ? 'focus' : music ? 'music' : weather === 'rain' ? 'rain' : weather === 'snow' ? 'snow' : period === 'night' ? 'sleep' : period === 'morning' ? 'morning' : 'idle';
    const theme = weather === 'rain' || weather === 'snow' ? 'ocean' : period === 'night' ? 'ocean' : period === 'evening' ? 'rose' : season === 'spring' || season === 'summer' ? 'forest' : period === 'morning' || season === 'autumn' ? 'paper' : 'original';
    return { period, season, weather, mood, theme };
};
exports.contextAt = contextAt;
const liveContext = (now = Date.now()) => (0, exports.contextAt)(now, { weather: (0, exports.readSignal)('weather'), focus: (0, exports.readSignal)('focus'), music: (0, exports.readSignal)('music') });
exports.liveContext = liveContext;
const currentTheme = () => (0, exports.liveContext)().theme;
exports.currentTheme = currentTheme;
let lastTheme = '';
const notifyTheme = theme => { if (theme !== lastTheme) {
    lastTheme = theme;
    try {
        window.dispatchEvent(new CustomEvent(exports.themeEvent));
    }
    catch (e) { }
} };
exports.notifyTheme = notifyTheme;

},
"lib/layout.jsx":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.layoutCSS = exports.Movable = exports.makeLayout = exports.smartPosition = exports.positionOffset = exports.screenPosition = exports.normalizePosition = exports.SNAP_DISTANCE = exports.clampPosition = exports.syncLayout = exports.resetLayout = exports.setEditMode = void 0;
const uebersicht_1 = require("uebersicht");
const companion_data_js_1 = require("./companion-data.js");
const preferences_js_1 = require("./preferences.js");
// Only the layout module writes layout-*.json; tasks and weather stay untouched.
const dir = '"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const ids = ['calendar', 'clock', 'today', 'weather', 'shortcuts', 'next', 'dday', 'focus', 'system', 'music', 'companion'];
const modeEvent = 'jiji-layout-mode-v023';
const resetEvent = 'jiji-layout-reset-v023';
const mode = () => document.documentElement.getAttribute('data-jiji-layout-edit') === '1';
const setEditMode = enabled => {
    document.documentElement.setAttribute('data-jiji-layout-edit', enabled ? '1' : '0');
    window.dispatchEvent(new CustomEvent(modeEvent));
};
exports.setEditMode = setEditMode;
const resetLayout = () => {
    window.dispatchEvent(new CustomEvent(resetEvent));
};
exports.resetLayout = resetLayout;
const SYNC_EVENT = 'jiji-layout-sync-screen-v081';
const syncLayout = () => { const waits = []; window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: waits })); return Promise.all(waits).then(() => waits.length); };
exports.syncLayout = syncLayout;
const valid = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) && Math.abs(p.x) <= 50000 && Math.abs(p.y) <= 50000;
const limit = (value, min, max) => Math.max(min, Math.min(Math.max(min, max), value));
const clampPosition = (p, base, vw, vh) => ({
    x: Math.round(limit(p.x, 8 - base.left, vw - 8 - base.width - base.left)),
    y: Math.round(limit(p.y, 8 - base.top, vh - 8 - base.height - base.top))
});
exports.clampPosition = clampPosition;
// Smart alignment uses viewport CSS pixels, matching getBoundingClientRect.
exports.SNAP_DISTANCE = 7;
const GUIDE_ID = 'jiji-smart-guides-v024';
const anchors = (r, axis) => axis === 'x' ? [r.left, r.left + r.width / 2, r.left + r.width] : [r.top, r.top + r.height / 2, r.top + r.height];
const normalizePosition = p => valid(p) ? { x: p.x, y: p.y, ...(p.space === 'screen' ? { space: 'screen' } : {}) } : null;
exports.normalizePosition = normalizePosition;
const screenPosition = (base, offset) => ({ x: Math.round(base.left + offset.x), y: Math.round(base.top + offset.y), space: 'screen' });
exports.screenPosition = screenPosition;
const positionOffset = (p, base) => p.space === 'screen' ? { x: p.x - base.left, y: p.y - base.top } : { x: p.x, y: p.y };
exports.positionOffset = positionOffset;
const rectAt = (base, p) => ({ left: base.left + p.x, top: base.top + p.y, width: base.width, height: base.height });
const axisTargets = (others, axis, vw, vh) => {
    const extent = axis === 'x' ? vw : vh;
    return others.flatMap(r => anchors(r, axis).map((value, index) => ({ value, index, rect: r })))
        .concat([{ value: 8, index: 0, screen: true }, { value: extent / 2, index: 1, screen: true }, { value: extent - 8, index: 2, screen: true }]);
};
const axisMatches = (r, targets, axis) => anchors(r, axis).flatMap((value, index) => targets
    .filter(t => !t.screen || t.index === index)
    .map(t => ({ delta: t.value - value, index, target: t })));
const smartPosition = (raw, base, others, vw, vh) => {
    const p = (0, exports.clampPosition)(raw, base, vw, vh), start = rectAt(base, p);
    const targets = { x: axisTargets(others, 'x', vw, vh), y: axisTargets(others, 'y', vw, vh) };
    const snapped = { ...p };
    for (const axis of ['x', 'y']) {
        const candidates = axisMatches(start, targets[axis], axis).filter(m => {
            if (Math.abs(m.delta) > exports.SNAP_DISTANCE)
                return false;
            const trial = { ...p, [axis]: p[axis] + m.delta };
            return Math.abs((0, exports.clampPosition)(trial, base, vw, vh)[axis] - trial[axis]) <= .51;
        }).sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta) || Number(a.target.screen) - Number(b.target.screen) || Number(a.index !== a.target.index) - Number(b.index !== b.target.index));
        if (candidates.length)
            snapped[axis] += candidates[0].delta;
    }
    const position = (0, exports.clampPosition)(snapped, base, vw, vh), r = rectAt(base, position), guides = [];
    for (const axis of ['x', 'y']) {
        const cross = axis === 'x' ? 'top' : 'left', size = axis === 'x' ? 'height' : 'width', extent = axis === 'x' ? vh : vw;
        for (const m of axisMatches(r, targets[axis], axis)) {
            if (Math.abs(m.delta) > .51)
                continue;
            const t = m.target;
            const from = t.screen ? 0 : Math.max(0, Math.min(r[cross], t.rect[cross]) - 8);
            const to = t.screen ? extent : Math.min(extent, Math.max(r[cross] + r[size], t.rect[cross] + t.rect[size]) + 8);
            const existing = guides.find(g => g.axis === axis && Math.abs(g.value - t.value) < .51);
            if (existing) {
                existing.from = Math.min(existing.from, from);
                existing.to = Math.max(existing.to, to);
            }
            else
                guides.push({ axis, value: t.value, from, to });
        }
    }
    return { position, guides };
};
exports.smartPosition = smartPosition;
const peerRects = node => Array.from(document.querySelectorAll('.jiji-movable')).filter(n => n !== node && n.getClientRects().length > 0 && n.style.visibility !== 'hidden').map(n => n.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
const clearGuides = () => { const overlay = document.getElementById(GUIDE_ID); if (overlay)
    overlay.remove(); };
const showGuides = guides => {
    if (!guides.length) {
        clearGuides();
        return;
    }
    let overlay = document.getElementById(GUIDE_ID);
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = GUIDE_ID;
        overlay.setAttribute('aria-hidden', 'true');
        overlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;overflow:hidden;';
        document.body.appendChild(overlay);
    }
    // Keep the overlay outside transformed cards; it never intercepts clicks.
    while (overlay.firstChild)
        overlay.removeChild(overlay.firstChild);
    guides.forEach(g => {
        const line = document.createElement('div');
        line.style.cssText = 'position:absolute;pointer-events:none;background:#ff82c8;box-shadow:0 0 0 0.5px #462747,0 0 4px #ff82c880;';
        if (g.axis === 'x')
            Object.assign(line.style, { left: g.value + 'px', top: g.from + 'px', width: '1px', height: Math.max(1, g.to - g.from) + 'px' });
        else
            Object.assign(line.style, { top: g.value + 'px', left: g.from + 'px', height: '1px', width: Math.max(1, g.to - g.from) + 'px' });
        overlay.appendChild(line);
    });
};
const fileFor = id => dir + '/layout-' + id + '.json';
const quote = s => "'" + String(s).replace(/'/g, "'\"'\"'") + "'";
const load = id => (0, uebersicht_1.run)('/bin/cat ' + fileFor(id) + ' 2>/dev/null || /bin/echo null').then(raw => {
    try {
        const p = JSON.parse(raw);
        return (0, exports.normalizePosition)(p);
    }
    catch (e) {
        return null;
    }
});
const persist = (id, p) => {
    const dest = fileFor(id);
    return (0, uebersicht_1.run)('/bin/mkdir -p ' + dir + ' && tmp=$(/usr/bin/mktemp ' + dir + '/.layout-' + id + '.XXXXXX) && ( /usr/bin/printf %s ' + quote(JSON.stringify(p)) + ' > "$tmp" && /bin/mv -f "$tmp" ' + dest + ' || { /bin/rm -f "$tmp"; exit 1; } )');
};
// One batch read per screen. Different widget bundles share this window registry.
const subscribePositions = (id, subscriber) => {
    const key = '__jijiLayoutSync081';
    if (!window[key]) {
        const state = { subs: new Map(), busy: false, timer: null };
        const tick = () => {
            if (state.busy || !state.subs.size)
                return;
            state.busy = true;
            const current = Array.from(state.subs.entries()).map(([k, sub]) => [k, sub, sub.ticket()]);
            const command = current.map(([k]) => '/bin/cat ' + fileFor(k) + ' 2>/dev/null || /usr/bin/printf null; /usr/bin/printf "\\n"').join('; ');
            Promise.resolve().then(() => (0, uebersicht_1.run)(command)).then(raw => {
                const rows = String(raw).trim().split('\n');
                if (rows.length !== current.length)
                    return;
                current.forEach(([k, sub, t], i) => { if (state.subs.get(k) !== sub)
                    return; try {
                    const p = (0, exports.normalizePosition)(JSON.parse(rows[i]));
                    if (p)
                        sub.receive(p, t);
                }
                catch (e) { } });
            }).catch(() => { }).finally(() => { state.busy = false; });
        };
        state.timer = window.setInterval(tick, 2500);
        window[key] = state;
    }
    const state = window[key];
    state.subs.set(id, subscriber);
    return () => { if (state.subs.get(id) === subscriber)
        state.subs.delete(id); if (!state.subs.size) {
        window.clearInterval(state.timer);
        if (window[key] === state)
            delete window[key];
    } };
};
// Stable ref per card: no dependency on React hooks or render-time DOM changes.
const makeLayout = (id, label) => {
    if (ids.indexOf(id) < 0)
        throw Error('Invalid layout id');
    let cleanup = null;
    const ref = node => {
        if (cleanup) {
            cleanup();
            cleanup = null;
        }
        if (!node)
            return;
        const layer = node.querySelector('.jiji-edit-layer');
        if (!layer)
            return;
        const status = layer.querySelector('.jiji-layout-status');
        const root = node.parentElement.classList.contains('jiji-clock-grid') ? node.parentElement.parentElement : node.parentElement;
        let prefs = (0, preferences_js_1.readPreferences)(), scale = prefs.widgets[id].scale / 100;
        const content = node.querySelector('.jiji-content');
        node.style.transformOrigin = 'top left';
        let desired = { x: 0, y: 0 }, shown = { x: 0, y: 0 }, hasSaved = false, alive = true, version = 0, drag = null, queue = Promise.resolve(), error = false, pending = 0;
        const normalStatus = () => { status.textContent = error ? '저장 실패 · 다시 이동해 주세요' : label + ' · 드래그'; };
        const baseRect = () => { const r = node.getBoundingClientRect(); return { left: r.left - shown.x, top: r.top - shown.y, width: r.width, height: r.height }; };
        const apply = () => {
            // Measure the scaled rectangle with the previous translation before clamping.
            const transform = () => { node.style.transform = 'translate(' + shown.x + 'px,' + shown.y + 'px) scale(' + scale + ')'; };
            transform();
            shown = hasSaved || scale !== 1 ? (0, exports.clampPosition)((0, exports.positionOffset)(desired, baseRect()), baseRect(), window.innerWidth, window.innerHeight) : { x: 0, y: 0 };
            transform();
        };
        const save = () => {
            const snapshot = { ...desired };
            const ticket = ++version;
            pending++;
            error = false;
            status.textContent = '위치 저장 중…';
            queue = queue.catch(() => { }).then(() => persist(id, snapshot)).then(() => {
                if (alive && ticket === version) {
                    error = false;
                    normalStatus();
                }
            }).catch(() => { if (alive && ticket === version) {
                error = true;
                normalStatus();
            } }).finally(() => { pending--; });
            return queue;
        };
        const finish = () => {
            if (!drag)
                return;
            const active = drag;
            drag = null;
            clearGuides();
            node.classList.remove('jiji-dragging');
            if (root)
                root.style.zIndex = active.z;
            if (layer.hasPointerCapture && layer.hasPointerCapture(active.id))
                try {
                    layer.releasePointerCapture(active.id);
                }
                catch (e) { }
            if (active.moved)
                save();
            else
                normalStatus();
        };
        const editChanged = () => {
            if (!mode()) {
                finish();
                clearGuides();
            }
            node.classList.toggle('jiji-editing', mode());
            normalStatus();
        };
        const applyTheme = () => { if (content) {
            const t = prefs.widgets[id].theme;
            content.style.filter = preferences_js_1.filters[t === 'auto' ? (0, companion_data_js_1.currentTheme)() : t] || 'none';
        } };
        const preferencesChanged = () => {
            finish();
            prefs = (0, preferences_js_1.readPreferences)();
            const pref = prefs.widgets[id];
            scale = pref.scale / 100;
            node.style.visibility = pref.visible ? '' : 'hidden';
            node.style.pointerEvents = pref.visible ? '' : 'none';
            node.setAttribute('aria-hidden', pref.visible ? 'false' : 'true');
            if (content) {
                content.style.opacity = String(pref.opacity / 100);
                applyTheme();
            }
            apply();
        };
        const reset = () => { finish(); ++version; desired = { x: 0, y: 0 }; hasSaved = false; apply(); save(); };
        const flushPreset = e => { finish(); if (Array.isArray(e.detail))
            e.detail.push(queue.then(() => { if (error)
                throw Error('위치 저장 실패 · 다시 이동해 주세요'); })); };
        const accept = p => { desired = (0, exports.normalizePosition)(p); hasSaved = desired.space === 'screen' || desired.x !== 0 || desired.y !== 0; apply(); };
        const applyPreset = e => { const p = e.detail && e.detail[id]; if (!valid(p))
            return; finish(); ++version; accept(p); normalStatus(); };
        const down = e => {
            if (!mode() || e.button !== 0 || drag || e.target.closest('button'))
                return;
            e.preventDefault();
            e.stopPropagation();
            clearGuides();
            drag = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: shown.x, startY: shown.y, moved: false, z: root ? root.style.zIndex : '' };
            node.classList.add('jiji-dragging');
            if (root)
                root.style.zIndex = '1000';
            if (layer.setPointerCapture)
                try {
                    layer.setPointerCapture(e.pointerId);
                }
                catch (err) { }
        };
        const move = e => {
            if (!drag || e.pointerId !== drag.id)
                return;
            if (e.buttons === 0) {
                finish();
                return;
            }
            const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
            if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 3)
                return;
            if (!drag.moved) {
                ++version;
                drag.moved = true;
            }
            e.preventDefault();
            const raw = { x: drag.startX + dx, y: drag.startY + dy };
            const result = prefs.snap ? (0, exports.smartPosition)(raw, baseRect(), peerRects(node), window.innerWidth, window.innerHeight) : { position: (0, exports.clampPosition)(raw, baseRect(), window.innerWidth, window.innerHeight), guides: [] };
            desired = (0, exports.screenPosition)(baseRect(), result.position);
            hasSaved = true;
            apply();
            showGuides(result.guides);
            // Store the actual top-left position, not the offset from a screen-dependent CSS anchor.
            desired = (0, exports.screenPosition)(baseRect(), shown);
        };
        const up = e => { if (drag && e.pointerId === drag.id)
            finish(); };
        const resize = () => { if (drag)
            finish(); apply(); };
        const blur = () => finish();
        const key = e => { if (e.key === 'Escape' && mode())
            (0, exports.setEditMode)(false); };
        layer.addEventListener('pointerdown', down);
        layer.addEventListener('lostpointercapture', up);
        window.addEventListener('pointermove', move, true);
        window.addEventListener('pointerup', up, true);
        window.addEventListener('pointercancel', up, true);
        window.addEventListener('blur', blur);
        window.addEventListener('resize', resize);
        window.addEventListener('keydown', key);
        window.addEventListener(modeEvent, editChanged);
        window.addEventListener(resetEvent, reset);
        window.addEventListener(preferences_js_1.preferencesEvent, preferencesChanged);
        window.addEventListener(companion_data_js_1.themeEvent, applyTheme);
        window.addEventListener('jiji-layout-flush-v060', flushPreset);
        window.addEventListener('jiji-layout-preset-v060', applyPreset);
        editChanged();
        preferencesChanged();
        const ticket = version;
        const initial = load(id).then(p => { if (alive && ticket === version && !drag && p)
            accept(p); }).catch(() => { });
        const captureScreen = e => { if (!Array.isArray(e.detail) || !prefs.widgets[id].visible)
            return; e.detail.push(initial.then(() => { if (!alive)
            return; finish(); desired = (0, exports.screenPosition)(baseRect(), shown); hasSaved = true; apply(); return save(); }).then(() => { if (error)
            throw Error(label + ' 위치 저장 실패'); })); };
        window.addEventListener(SYNC_EVENT, captureScreen);
        const unsubscribe = subscribePositions(id, { ticket: () => pending || drag ? -1 : version, receive: (p, t) => { if (!alive || t < 0 || version !== t || pending || drag || error)
                return; if (p.x === desired.x && p.y === desired.y && p.space === desired.space)
                return; ++version; accept(p); } });
        cleanup = () => {
            finish();
            alive = false;
            unsubscribe();
            window.removeEventListener(SYNC_EVENT, captureScreen);
            layer.removeEventListener('pointerdown', down);
            layer.removeEventListener('lostpointercapture', up);
            window.removeEventListener('pointermove', move, true);
            window.removeEventListener('pointerup', up, true);
            window.removeEventListener('pointercancel', up, true);
            window.removeEventListener('blur', blur);
            window.removeEventListener('resize', resize);
            window.removeEventListener('keydown', key);
            window.removeEventListener(modeEvent, editChanged);
            window.removeEventListener(resetEvent, reset);
            window.removeEventListener(preferences_js_1.preferencesEvent, preferencesChanged);
            window.removeEventListener(companion_data_js_1.themeEvent, applyTheme);
            window.removeEventListener('jiji-layout-flush-v060', flushPreset);
            window.removeEventListener('jiji-layout-preset-v060', applyPreset);
        };
        // Only this instance receives an individual reset.
        node.jijiReset = reset;
    };
    return { id, label, ref };
};
exports.makeLayout = makeLayout;
const Movable = ({ layout, children }) => React.createElement("div", { className: "jiji-movable", ref: layout.ref },
    React.createElement("div", { className: "jiji-content" }, children),
    React.createElement("div", { className: "jiji-edit-layer" },
        React.createElement("div", { className: "jiji-layout-status" },
            layout.label,
            " \u00B7 \uB4DC\uB798\uADF8"),
        React.createElement("div", { className: "jiji-layout-actions" },
            React.createElement("button", { type: "button", className: "jiji-layout-action", onClick: e => { const n = e.currentTarget.closest('.jiji-movable'); if (n && n.jijiReset)
                    n.jijiReset(); } }, "\uCD08\uAE30\uD654"),
            React.createElement("button", { type: "button", className: "jiji-layout-action jiji-done", onClick: () => (0, exports.setEditMode)(false) }, "\uC644\uB8CC")),
        layout.id === 'shortcuts' ? React.createElement("button", { type: "button", className: "jiji-layout-action jiji-reset-all", onClick: exports.resetLayout }, "\uC804\uCCB4 \uC704\uCE58 \uCD08\uAE30\uD654") : null));
exports.Movable = Movable;
exports.layoutCSS = `
 .jiji-movable{position:relative;min-width:0;overflow:visible;}
 .jiji-content{position:relative;}
 .jiji-movable[aria-hidden="true"] *{animation-play-state:paused!important;}
 .jiji-edit-layer{display:none;position:absolute;inset:0;box-sizing:border-box;z-index:50;border:1.5px dashed #e1eaff;border-radius:21px;background:rgba(25,43,77,.44);color:#fff;align-items:center;justify-content:center;flex-direction:column;gap:8px;cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none;text-shadow:0 1px 3px #12233d;}
 .jiji-movable.jiji-editing>.jiji-edit-layer{display:flex;}
 .jiji-movable.jiji-dragging{z-index:100;}
 .jiji-movable.jiji-dragging>.jiji-edit-layer{cursor:grabbing;background:rgba(25,43,77,.30);border-style:solid;}
 .jiji-layout-status{font-size:11px;font-weight:650;padding:5px 8px;background:#24395dcc;border-radius:7px;pointer-events:none;text-align:center;}
 .jiji-layout-actions{display:flex;gap:5px;}
 .jiji-edit-layer .jiji-layout-action,.jiji-edit-trigger{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-direction:row;width:auto;height:auto;min-height:22px;min-width:0;padding:4px 7px;margin:0;border:1px solid #ffffff50;border-radius:7px;background:#ffffff26;color:#fff;font-size:10px;font-weight:600;line-height:1.2;box-shadow:none;text-shadow:none;transform:none;cursor:pointer;}
 .jiji-edit-layer .jiji-done{background:#e0b0c0;color:#50384a;border-color:#f4dce7;}
 .jiji-edit-layer .jiji-layout-action:hover,.jiji-edit-trigger:hover{background:#ffffff65;transform:none;}
 .jiji-edit-layer .jiji-reset-all{font-size:9px;}
 .jiji-shortcut-title{display:flex;align-items:center;justify-content:space-between;}
 .jiji-shortcut-title .jiji-edit-trigger{color:#624355;background:#f8d6df88;border-color:#ffffff45;padding:3px 7px;min-height:20px;}
`;

},
"lib/music-data.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.coverData = exports.progress = exports.timeText = exports.choosePlayer = exports.hasTrack = exports.normalizeSample = exports.sourceNames = exports.sources = void 0;
exports.sources = ['music', 'spotify'];
exports.sourceNames = { music: 'Apple Music', spotify: 'Spotify' };
const text = v => typeof v === 'string' ? v.slice(0, 1000) : '';
const number = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
const artURL = v => { try {
    const u = new URL(v);
    return u.protocol === 'https:' && ['i.scdn.co', 'mosaic.scdn.co', 'image-cdn-ak.spotifycdn.com', 'image-cdn-fa.spotifycdn.com'].includes(u.hostname) ? u.href : '';
}
catch (e) {
    return '';
} };
const normalizeSample = raw => {
    const x = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!x || !Array.isArray(x.players) || !Number.isFinite(x.at))
        throw Error('Invalid music response');
    const players = exports.sources.map(source => {
        const p = x.players.find(p => p && p.source === source) || {};
        const status = ['closed', 'idle', 'playing', 'paused', 'error'].includes(p.status) ? p.status : 'error';
        const title = text(p.title), id = text(p.id), artist = text(p.artist), album = text(p.album);
        return { source, status, title, id, artist, album, duration: number(p.duration), position: number(p.position), artwork: source === 'spotify' ? artURL(p.artwork) : '', key: JSON.stringify([source, id, title, artist, album]), code: number(p.code) ?? (typeof p.code === 'number' ? p.code : 0) };
    });
    return { at: x.at, players };
};
exports.normalizeSample = normalizeSample;
const hasTrack = p => !!p && ['playing', 'paused'].includes(p.status) && !!p.title;
exports.hasTrack = hasTrack;
const choosePlayer = (sample, mode = 'auto', last = '') => {
    if (!sample)
        return null;
    const a = sample.players;
    if (exports.sources.includes(mode))
        return a.find(p => p.source === mode) || null;
    for (const status of ['playing', 'paused']) {
        const found = a.filter(p => p.status === status && (0, exports.hasTrack)(p));
        if (found.length)
            return found.find(p => p.source === last) || found[0];
    }
    return a.find(p => p.status === 'idle') || a.find(p => p.status === 'error') || null;
};
exports.choosePlayer = choosePlayer;
const timeText = n => n === null || !Number.isFinite(n) ? '—' : Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
exports.timeText = timeText;
const progress = (p) => p && p.position !== null && p.duration !== null && p.duration > 0 ? Math.min(100, Math.max(0, p.position / p.duration * 100)) : null;
exports.progress = progress;
const coverData = v => { const t = String(v || '').trim(); return t.length <= 140000 && /^\/9j\/[A-Za-z0-9+/=]+$/.test(t) ? 'data:image/jpeg;base64,' + t : ''; };
exports.coverData = coverData;

},
"lib/performance.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.quoteArg = exports.helper = exports.setEconomy = exports.economy = void 0;
const economy = () => { try {
    return document.documentElement.getAttribute('data-jiji-economy') === '1';
}
catch (e) {
    return false;
} };
exports.economy = economy;
const setEconomy = value => { document.documentElement.setAttribute('data-jiji-economy', value ? '1' : '0'); };
exports.setEconomy = setEconomy;
exports.helper = '/usr/bin/python3 "$HOME/Library/Application Support/Jiji Desktop/widgets/Jiji.widget/lib/maintenance.py"';
const quoteArg = s => "'" + String(s).replace(/'/g, "'\"'\"'") + "'";
exports.quoteArg = quoteArg;

},
"lib/preferences.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.linkCommand = exports.validateLink = exports.savePreferences = exports.loadPreferences = exports.previewPreferences = exports.readPreferences = exports.normalizePreferences = exports.normalizeLink = exports.freshPreferences = exports.defaultWidget = exports.preferencesEvent = exports.defaultLinks = exports.filters = exports.themeNames = exports.widgetNames = void 0;
const uebersicht_1 = require("uebersicht");
exports.widgetNames = { calendar: '달력', clock: '시계', today: '오늘의 배달 목록', weather: '날씨', shortcuts: '바로가기', next: '다음 일정', dday: 'D-Day', focus: '집중 타이머', system: '시스템 모니터', music: '음악 플레이어', companion: '지지의 하루' };
exports.themeNames = { original: 'Twilight · 기본', rose: 'Rose · 장미빛', forest: 'Forest · 숲', ocean: 'Ocean · 바다', paper: 'Paper · 차분한 색감', auto: 'Auto · 시간과 날씨' };
exports.filters = { original: 'none', rose: 'hue-rotate(325deg) saturate(0.88)', forest: 'hue-rotate(285deg) saturate(0.68)', ocean: 'hue-rotate(15deg) saturate(0.85)', paper: 'saturate(0.38) sepia(0.22)' };
exports.defaultLinks = [{ label: '캘린더', type: 'app', target: 'Calendar' }, { label: '메모하기', type: 'app', target: 'Notes' }, { label: '미리 알림', type: 'app', target: 'Reminders' }, { label: '업무 폴더', type: 'folder', target: '~/Desktop' }];
const dir = '"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const file = dir + '/preferences.json';
const attr = 'data-jiji-preferences-v030';
exports.preferencesEvent = 'jiji-preferences-v030';
const clamp = (v, min, max, def) => typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(max, Math.max(min, v))) : def;
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const defaultWidget = () => ({ visible: true, scale: 100, opacity: 100, theme: 'original' });
exports.defaultWidget = defaultWidget;
const freshPreferences = () => ({ version: 1, widgets: Object.fromEntries(Object.keys(exports.widgetNames).map(id => [id, (0, exports.defaultWidget)()])), links: exports.defaultLinks.map(x => ({ ...x })), snap: true });
exports.freshPreferences = freshPreferences;
const normalizeLink = (x, fallback) => {
    if (!x || typeof x !== 'object')
        return { ...fallback };
    const type = ['app', 'url', 'folder'].includes(x.type) ? x.type : fallback.type;
    const label = typeof x.label === 'string' ? x.label.slice(0, 20) : fallback.label;
    const target = typeof x.target === 'string' ? x.target.slice(0, 2048) : fallback.target;
    return { label, type, target };
};
exports.normalizeLink = normalizeLink;
const normalizePreferences = p => {
    const d = (0, exports.freshPreferences)();
    if (!p || p.version !== 1)
        return d;
    for (const id of Object.keys(exports.widgetNames)) {
        const v = (p.widgets || {})[id];
        if (!v || typeof v !== 'object')
            continue;
        d.widgets[id] = { visible: v.visible !== false, scale: clamp(v.scale, 70, 150, 100), opacity: clamp(v.opacity, 25, 100, 100), theme: own(exports.themeNames, v.theme) ? v.theme : 'original' };
    }
    if (Array.isArray(p.links))
        d.links = d.links.map((v, i) => (0, exports.normalizeLink)(p.links[i], v));
    d.snap = p.snap !== false;
    return d;
};
exports.normalizePreferences = normalizePreferences;
const readPreferences = () => { try {
    return (0, exports.normalizePreferences)(JSON.parse(document.documentElement.getAttribute(attr) || 'null'));
}
catch (e) {
    return (0, exports.freshPreferences)();
} };
exports.readPreferences = readPreferences;
const previewPreferences = p => { document.documentElement.setAttribute(attr, JSON.stringify((0, exports.normalizePreferences)(p))); window.dispatchEvent(new CustomEvent(exports.preferencesEvent)); };
exports.previewPreferences = previewPreferences;
const quote = s => "'" + String(s).replace(/'/g, "'\"'\"'") + "'";
const loadPreferences = () => (0, uebersicht_1.run)('if [ -e ' + file + ' ]; then /bin/cat ' + file + '; else /bin/echo null; fi').then(s => (0, exports.normalizePreferences)(JSON.parse(s)));
exports.loadPreferences = loadPreferences;
const savePreferences = p => (0, uebersicht_1.run)('/bin/mkdir -p ' + dir + ' && tmp=$(/usr/bin/mktemp ' + dir + '/.preferences.XXXXXX) && ( /usr/bin/printf %s ' + quote(JSON.stringify((0, exports.normalizePreferences)(p))) + ' > "$tmp" && /bin/mv -f "$tmp" ' + file + ' || { /bin/rm -f "$tmp"; exit 1; } )');
exports.savePreferences = savePreferences;
const validateLink = x => {
    const label = x.label.trim(), target = x.target.trim();
    if (!label || !target || /[\x00-\x1f\x7f]/.test(target))
        return '이름과 대상을 입력해 주세요.';
    if (x.type === 'url') {
        try {
            const u = new URL(target);
            if (!['http:', 'https:'].includes(u.protocol) || !u.hostname)
                throw Error();
        }
        catch (e) {
            return 'http:// 또는 https:// 주소를 입력해 주세요.';
        }
    }
    else if (x.type === 'folder' && !target.startsWith('/') && !target.startsWith('~/'))
        return '폴더는 / 또는 ~/로 시작하는 경로를 입력해 주세요.';
    else if (x.type === 'app' && target.startsWith('-'))
        return '앱 이름을 입력해 주세요.';
    return '';
};
exports.validateLink = validateLink;
const linkCommand = x => {
    if ((0, exports.validateLink)(x))
        throw Error('바로가기 설정을 확인해 주세요.');
    const target = x.target.trim();
    if (x.type === 'app')
        return '/usr/bin/open -a ' + quote(target);
    if (x.type === 'folder' && target.startsWith('~/'))
        return '/usr/bin/open -- "$HOME"/' + quote(target.slice(2));
    return '/usr/bin/open -- ' + quote(target);
};
exports.linkCommand = linkCommand;

},
"lib/presets.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.report = exports.writeFiles = exports.parseAction = exports.parseDisplayAction = exports.modes = void 0;
exports.normalizeSnapshot = normalizeSnapshot;
exports.normalizeArchive = normalizeArchive;
exports.defaultMode = defaultMode;
exports.transactionCommand = transactionCommand;
exports.executePreset = executePreset;
exports.normalizeDisplays = normalizeDisplays;
const uebersicht_1 = require("uebersicht");
const preferences_js_1 = require("./preferences.js");
const layout_jsx_1 = require("./layout.jsx");
const ids = Object.keys(preferences_js_1.widgetNames);
exports.modes = { work: '업무', focus: '집중', rest: '휴식', home: '집' };
const visible = { work: ['calendar', 'clock', 'today', 'weather', 'shortcuts', 'next', 'system'], focus: ['clock', 'today', 'focus', 'next'], rest: ['clock', 'weather', 'music', 'companion'], home: ['calendar', 'clock', 'weather', 'today', 'dday', 'music', 'companion'] };
const dir = '"$HOME/Library/Application Support/Jiji Desktop/Jiji-data"';
const quote = s => "'" + String(s).replace(/'/g, "'\"'\"'") + "'";
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const read = async (f) => JSON.parse(await (0, uebersicht_1.run)('/bin/cat ' + dir + '/' + f + ' 2>/dev/null || /bin/echo null'));
const pos = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) && Math.abs(p.x) <= 50000 && Math.abs(p.y) <= 50000 ? { x: p.x, y: p.y, ...(p.space === 'screen' ? { space: 'screen' } : {}) } : { x: 0, y: 0 };
function normalizeSnapshot(s) {
    if (!s || !s.widgets || typeof s.widgets !== 'object' || !s.layout || typeof s.layout !== 'object')
        throw Error('프리셋 형식이 올바르지 않습니다.');
    const widgets = (0, preferences_js_1.normalizePreferences)({ version: 1, widgets: s.widgets }).widgets;
    return { widgets, layout: Object.fromEntries(ids.map(id => [id, pos(s.layout[id])])), snap: s.snap !== false };
}
function normalizeArchive(a) {
    if (a === null)
        return { version: 1, slots: {}, previous: null, active: null };
    if (!a || a.version !== 1 || !a.slots || typeof a.slots !== 'object')
        throw Error('프리셋 파일 형식 오류');
    const slots = {};
    for (const k of Object.keys(exports.modes))
        if (own(a.slots, k))
            slots[k] = normalizeSnapshot(a.slots[k]);
    return { version: 1, slots, previous: a.previous ? normalizeSnapshot(a.previous) : null, active: own(exports.modes, a.active) ? a.active : null };
}
function defaultMode(id, current) {
    if (!own(exports.modes, id))
        throw Error('알 수 없는 모드');
    const s = normalizeSnapshot(current);
    for (const k of ids)
        s.widgets[k] = { ...s.widgets[k], visible: visible[id].includes(k) };
    return s;
}
const parseDisplayAction = a => { const m = /^display-(switch|save)-(work|home)-([a-f0-9]{64})$/.exec(a); return m ? { kind: m[1], mode: m[2], key: m[3] } : null; };
exports.parseDisplayAction = parseDisplayAction;
const parseAction = a => { const d = (0, exports.parseDisplayAction)(a); if (d)
    return { kind: 'display', ...{ display: d } }; const m = /^preset-(apply|save)-(work|focus|rest|home)$/.exec(a); return m ? { kind: m[1], id: m[2] } : a === 'preset-undo' ? { kind: 'undo' } : null; };
exports.parseAction = parseAction;
const flush = async () => { (0, layout_jsx_1.setEditMode)(false); const waits = []; window.dispatchEvent(new CustomEvent('jiji-layout-flush-v060', { detail: waits })); await Promise.all(waits); };
const capture = async () => { const p = await (0, preferences_js_1.loadPreferences)(); const all = await Promise.all(ids.map(id => read('layout-' + id + '.json'))); return { preferences: p, snapshot: normalizeSnapshot({ widgets: p.widgets, snap: p.snap, layout: Object.fromEntries(ids.map((id, i) => [id, all[i]])) }) }; };
// Stage all changed JSON files, then replace individually; roll back on ordinary errors.
function transactionCommand(files) {
    const names = Object.keys(files);
    if (!names.length || names.some(n => !['presets.json', 'preferences.json', 'preset-status.json', 'display-profiles.json', ...ids.map(id => 'layout-' + id + '.json')].includes(n)))
        throw Error('Invalid file');
    const lines = ['set -eu', 'umask 077', 'cd ' + dir, 'stage=$(/usr/bin/mktemp -d .preset-txn.XXXXXX)', 'committing=0', 'cleanup(){ rc=$?; trap - EXIT; if [ "$committing" = 1 ] && [ "$rc" != 0 ]; then for f in ' + names.join(' ') + '; do if [ -f "$stage/old/$f" ]; then /bin/mv -f "$stage/old/$f" "$f" || true; else /bin/rm -f "$f"; fi; done; fi; /bin/rm -rf "$stage"; exit "$rc"; }', 'trap cleanup EXIT', 'trap "exit 1" HUP INT TERM', '/bin/mkdir "$stage/old" "$stage/new"'];
    for (const n of names) {
        lines.push('if [ -f ' + n + ' ]; then /bin/cp -p ' + n + ' "$stage/old/' + n + '"; fi');
        lines.push('/usr/bin/printf %s ' + quote(JSON.stringify(files[n])) + ' > "$stage/new/' + n + '"');
    }
    lines.push('committing=1');
    for (const n of names)
        lines.push('/bin/mv -f "$stage/new/' + n + '" ' + n);
    lines.push('committing=0');
    return '/bin/bash -c ' + quote(lines.join('\n'));
}
const writeFiles = files => (0, uebersicht_1.run)(transactionCommand(files));
exports.writeFiles = writeFiles;
const report = (message, ok = true) => (0, exports.writeFiles)({ 'preset-status.json': { message, ok, at: Date.now() } });
exports.report = report;
async function executePreset(action) {
    const a = (0, exports.parseAction)(action);
    if (!a)
        throw Error('지원하지 않는 명령');
    if (a.kind === 'display')
        return executeDisplay(a.display);
    await flush();
    const { preferences, snapshot } = await capture();
    const archive = normalizeArchive(await read('presets.json'));
    if (a.kind === 'save') {
        archive.slots[a.id] = snapshot;
        archive.active = a.id;
        await (0, exports.writeFiles)({ 'presets.json': archive });
        return { message: exports.modes[a.id] + ' 모드 저장 완료', preferences: null };
    }
    const target = a.kind === 'undo' ? archive.previous : archive.slots[a.id] || defaultMode(a.id, snapshot);
    if (!target)
        throw Error('복원할 이전 배치가 없습니다.');
    const next = (0, preferences_js_1.normalizePreferences)({ ...preferences, widgets: target.widgets, snap: target.snap });
    // Links and all non-appearance data are preserved across profile switches.
    const files = { 'preferences.json': next };
    for (const id of ids)
        files['layout-' + id + '.json'] = target.layout[id];
    if (a.kind === 'apply' && !archive.slots[a.id])
        archive.slots[a.id] = target;
    archive.previous = snapshot;
    archive.active = a.kind === 'undo' ? null : a.id;
    files['presets.json'] = archive;
    await (0, exports.writeFiles)(files);
    (0, preferences_js_1.previewPreferences)(next);
    window.dispatchEvent(new CustomEvent('jiji-layout-preset-v060', { detail: target.layout }));
    return { message: a.kind === 'undo' ? '이전 배치 복원 완료' : exports.modes[a.id] + ' 모드 적용 완료', preferences: next };
}
const keyOK = k => typeof k === 'string' && /^[a-f0-9]{64}$/.test(k);
function normalizeDisplays(raw) {
    if (raw === null)
        return { version: 1, active: null, profiles: {} };
    if (!raw || raw.version !== 1 || !raw.profiles || typeof raw.profiles !== 'object' || Array.isArray(raw.profiles))
        throw Error('모니터 프로필 파일 오류');
    const profiles = {};
    for (const k of Object.keys(raw.profiles))
        if (keyOK(k))
            profiles[k] = normalizeSnapshot(raw.profiles[k]);
    return { version: 1, active: keyOK(raw.active) && own(profiles, raw.active) ? raw.active : null, profiles };
}
// Only one view may change the display archive at a time. Lock is local and released on completion.
const displayLock = 'display-switch.lock';
async function executeDisplay(a) {
    const acquired = (await (0, uebersicht_1.run)('cd ' + dir + ' && ( /bin/mkdir ' + displayLock + ' 2>/dev/null && /bin/echo yes || /bin/echo busy )')).trim() === 'yes';
    if (!acquired)
        throw Error('다른 화면에서 배치를 전환 중입니다. 잠시 후 재시도합니다.');
    try {
        const archive = normalizeDisplays(await read('display-profiles.json'));
        if (a.kind === 'switch' && archive.active === a.key) {
            // A second view may receive the same command; refresh its local view without another disk write.
            const target = archive.profiles[a.key], p = await (0, preferences_js_1.loadPreferences)();
            (0, preferences_js_1.previewPreferences)(p);
            window.dispatchEvent(new CustomEvent('jiji-layout-preset-v060', { detail: target.layout }));
            return { message: '현재 모니터 배치 유지', preferences: p };
        }
        await flush();
        const { preferences, snapshot } = await capture();
        if (a.kind === 'save' || !archive.active) {
            archive.profiles[a.key] = snapshot;
            archive.active = a.key;
            await (0, exports.writeFiles)({ 'display-profiles.json': archive });
            return { message: '현재 모니터 배치 저장 완료', preferences: null };
        }
        archive.profiles[archive.active] = snapshot;
        const presets = normalizeArchive(await read('presets.json'));
        const target = archive.profiles[a.key] || presets.slots[a.mode] || defaultMode(a.mode, snapshot);
        const next = (0, preferences_js_1.normalizePreferences)({ ...preferences, widgets: target.widgets, snap: target.snap });
        archive.profiles[a.key] = target;
        archive.active = a.key;
        // Keep existing one-step preset undo available; named preset slots are unchanged.
        presets.previous = snapshot;
        presets.active = null;
        const files = { 'preferences.json': next, 'display-profiles.json': archive, 'presets.json': presets };
        for (const id of ids)
            files['layout-' + id + '.json'] = target.layout[id];
        await (0, exports.writeFiles)(files);
        (0, preferences_js_1.previewPreferences)(next);
        window.dispatchEvent(new CustomEvent('jiji-layout-preset-v060', { detail: target.layout }));
        return { message: (a.mode === 'work' ? '외부 모니터' : '맥북 단독') + ' 배치 전환 완료', preferences: next };
    }
    finally {
        await (0, uebersicht_1.run)('cd ' + dir + ' && /bin/rmdir ' + displayLock + ' 2>/dev/null || true');
    }
}

},
"lib/system-data.js":function(module,exports,require){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.percent = exports.gb = exports.rateText = exports.netKind = exports.rates = exports.parseSample = void 0;
const number = s => typeof s === 'string' && /^\d+(?:\.\d+)?$/.test(s) && Number.isFinite(Number(s)) ? Number(s) : null;
const pct = n => n !== null && n >= 0 && n <= 100 ? n : null;
const parseSample = raw => {
    const d = {}, interfaces = [];
    for (const line of String(raw).split(/\r?\n/)) {
        const [key, a, b, c] = line.split('\t');
        if (key === 'iface' && ['wifi', 'lan'].includes(a) && /^[a-zA-Z0-9]+$/.test(b) && ['active', 'inactive', 'unknown'].includes(c))
            interfaces.push({ kind: a, dev: b, status: c });
        else if (key)
            d[key] = a;
    }
    const total = number(d.memTotal), used = number(d.memUsed), diskUsed = number(d.diskUsed), diskFree = number(d.diskFree);
    const mem = total > 0 && used !== null ? Math.min(100, used / total * 100) : null;
    const disk = diskUsed !== null && diskFree !== null && diskUsed + diskFree > 0 ? diskUsed / (diskUsed + diskFree) * 100 : null;
    return { cpu: pct(number(d.cpu)), gpu: pct(number(d.gpu)), battery: pct(number(d.battery)), power: ['ac', 'battery', 'charging'].includes(d.power) ? d.power : 'unknown', mem, memTotal: total, memUsed: used, disk, diskFree, model: (d.model || '').slice(0, 70), route: /^[a-zA-Z0-9]+$/.test(d.route || '') ? d.route : '', interfaces, rx: number(d.rx), tx: number(d.tx), at: number(d.at) };
};
exports.parseSample = parseSample;
const rates = (prev, next) => {
    const none = { down: null, up: null };
    if (!prev || !next.route || prev.route !== next.route || [prev.at, next.at, prev.rx, next.rx, prev.tx, next.tx].some(n => n === null))
        return none;
    const dt = next.at - prev.at;
    if (dt <= 0 || dt > 40 || next.rx < prev.rx || next.tx < prev.tx)
        return none;
    return { down: (next.rx - prev.rx) * 8 / dt / 1e6, up: (next.tx - prev.tx) * 8 / dt / 1e6 };
};
exports.rates = rates;
const netKind = (s, kind) => { const p = s.interfaces.filter(x => x.kind === kind); return p.some(x => x.status === 'active') ? '연결' : p.length && p.every(x => x.status === 'inactive') ? '미연결' : p.length ? '확인 불가' : '장치 없음'; };
exports.netKind = netKind;
const rateText = n => n === null ? '—' : n < 1 ? (n * 1000).toFixed(0) + ' Kbps' : n.toFixed(1) + ' Mbps';
exports.rateText = rateText;
const gb = n => n === null ? '—' : (n / 1073741824).toFixed(1) + ' GiB';
exports.gb = gb;
const percent = n => n === null ? '—' : Math.round(n) + '%';
exports.percent = percent;

}
};
const cache={};function run(command){const bridge=window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.jijiRun;if(!bridge)return Promise.reject(Error('native bridge unavailable'));return bridge.postMessage(command);}
function load(id){if(id==='uebersicht')return {run};if(cache[id])return cache[id].exports;const m={exports:{}};cache[id]=m;modules[id](m,m.exports,p=>{if(p==='uebersicht')return load(p);const out=id.split('/').slice(0,-1);for(const a of p.split('/')){if(a==='..')out.pop();else if(a!=='.')out.push(a);}return load(out.join('/'));});return m.exports;}
const files=["01-clock.jsx","02-today.jsx","03-weather.jsx","04-shortcuts.jsx","05-next.jsx","06-dday.jsx","07-focus.jsx","08-settings.jsx","09-system.jsx","10-music.jsx","11-companion.jsx"]; const settings=files.indexOf('08-settings.jsx'); const jobs=[];
function mount(file,i){const m=load(file),el=document.createElement('div');el.id='widget-'+i;el.className='widget-host';document.body.appendChild(el);let state=m.initialState||{}, busy=false;const paint=()=>{try{ReactDOM.render(m.render(state,dispatch),el);}catch(e){console.error(file,e);el.textContent='위젯 오류: '+file;}};function dispatch(e){try{state=m.updateState?m.updateState(e,state):{...state,...e};paint();}catch(err){console.error(file,err);}};paint();const tick=()=>{if(busy)return;busy=true;Promise.resolve().then(()=>typeof m.command==='function'?m.command(dispatch):typeof m.command==='string'?run(m.command).then(output=>dispatch({output})):null).catch(e=>console.error(file,e)).finally(()=>busy=false);};jobs.push(tick);tick();if(Number.isFinite(m.refreshFrequency)&&m.refreshFrequency>0)setInterval(tick,m.refreshFrequency);}
// Preferences must mount before other cards. All share one DOM and one module registry.
mount(files[settings],settings);files.forEach((f,i)=>{if(i!==settings)mount(f,i);});window.jijiRefresh=()=>jobs.forEach(f=>f());
})();
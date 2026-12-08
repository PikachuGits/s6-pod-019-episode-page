"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RICH_TEXT_ALLOWED_TAGS = exports.INTRO_COLLAPSE_LINES = void 0;
exports.setPlatformHostAllowlist = setPlatformHostAllowlist;
exports.getPlatformHostAllowlist = getPlatformHostAllowlist;
exports.nodesToText = nodesToText;
exports.sanitizeRichText = sanitizeRichText;
exports.estimateLines = estimateLines;
exports.shouldCollapse = shouldCollapse;
exports.buildSharePath = buildSharePath;
exports.resolveChapterIndex = resolveChapterIndex;
exports.progressPercent = progressPercent;
exports.formatTime = formatTime;
exports.isAllowedClipboardUrl = isAllowedClipboardUrl;
exports.isOffline = isOffline;
exports.INTRO_COLLAPSE_LINES = 8;
/** rich-text 只放行这些结构性标签，其余标签与其属性一律丢弃。 */
exports.RICH_TEXT_ALLOWED_TAGS = ['p', 'br', 'strong', 'em', 'span', 'div'];
const SCRIPT_OR_TAG = /<[^>]*>/g;
/**
 * 其他平台链接的主机白名单。
 * 默认值只服务 mock；真实环境在 app.onLaunch 拉到后台配置后调用 setPlatformHostAllowlist 覆盖，
 * 不把业务配置写死在页面里。
 */
let platformHosts = ['example.invalid'];
function setPlatformHostAllowlist(hosts) {
    const next = (Array.isArray(hosts) ? hosts : [])
        .map((item) => String(item || '').trim().toLowerCase())
        .filter((item) => item.length > 0);
    platformHosts = next.length > 0 ? next : [];
}
function getPlatformHostAllowlist() {
    return platformHosts.slice();
}
/** rich-text nodes -> 纯文本，便于估算行数与无障碍朗读。 */
function nodesToText(nodes) {
    if (!Array.isArray(nodes))
        return '';
    return nodes
        .map((node) => {
        if (node == null)
            return '';
        if (typeof node === 'string')
            return node;
        if (node.type === 'text')
            return node.text || '';
        if (Array.isArray(node.children))
            return nodesToText(node.children);
        return '';
    })
        .join('');
}
/**
 * rich-text 入参消毒：只保留 text 节点（含字符串简写），剥掉标签与全部属性，
 * 未知节点与其属性一律丢弃，避免接口数据里混入标签造成注入。
 */
function sanitizeRichText(nodes) {
    const clean = (list) => {
        const out = [];
        for (const node of list) {
            if (node == null)
                continue;
            if (typeof node === 'string') {
                out.push({ type: 'text', text: node.replace(SCRIPT_OR_TAG, '') });
                continue;
            }
            if (node.type === 'text' && typeof node.text === 'string') {
                out.push({ type: 'text', text: node.text.replace(SCRIPT_OR_TAG, '') });
                continue;
            }
            const children = Array.isArray(node.children) ? clean(node.children) : [];
            // 只保留白名单标签的结构，属性（含 on* 事件、style、src）全部丢掉。
            const tag = String(node.tagName || '').toLowerCase();
            if (exports.RICH_TEXT_ALLOWED_TAGS.indexOf(tag) >= 0) {
                out.push({ type: 'element', tagName: tag, children });
                continue;
            }
            out.push(...children);
        }
        return out;
    };
    return Array.isArray(nodes) ? clean(nodes) : [];
}
/** 估算文本行数：CJK 按 1 个字符宽，ASCII 按 0.55 个字符宽。 */
function estimateLines(text, charsPerLine) {
    const width = Number(charsPerLine) > 0 ? Number(charsPerLine) : 18;
    let used = 0;
    let lines = 0;
    for (const ch of String(text || '')) {
        if (ch === '\n') {
            lines += 1;
            used = 0;
            continue;
        }
        used += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1 : 0.55;
        if (used >= width) {
            lines += 1;
            used = 0;
        }
    }
    if (used > 0 || lines === 0)
        lines += 1;
    return lines;
}
/**
 * 是否折叠。measuredHeight 优先（真实渲染高度），否则用行数估算。
 * 8 行及以内不折叠，超过 8 行折叠并展示「展开」。
 */
function shouldCollapse(options = {}) {
    const { measuredHeight, lineHeight, lines } = options;
    if (Number(measuredHeight) > 0 && Number(lineHeight) > 0) {
        return Number(measuredHeight) > Number(lineHeight) * exports.INTRO_COLLAPSE_LINES;
    }
    return Number(lines || 0) > exports.INTRO_COLLAPSE_LINES;
}
/** 分享路径：必须带 slug 与 from=share。 */
function buildSharePath(slug, from) {
    const safeSlug = encodeURIComponent(String(slug || '').trim());
    const source = from || 'share';
    return `/pages/podcast/episode?slug=${safeSlug}&from=${source}`;
}
/** 当前时间点落在哪一章；返回 -1 表示在第一章开始之前。 */
function resolveChapterIndex(chapters, currentTime) {
    if (!Array.isArray(chapters) || chapters.length === 0)
        return -1;
    const now = Number(currentTime) || 0;
    let index = -1;
    for (let i = 0; i < chapters.length; i += 1) {
        if (now >= Number(chapters[i].start_sec || 0))
            index = i;
        else
            break;
    }
    return index;
}
/** 播放进度条比例，0–100 的整数，避免出现 NaN 或 >100。 */
function progressPercent(currentTime, durationSec) {
    const total = Number(durationSec) || 0;
    if (total <= 0)
        return 0;
    const ratio = (Number(currentTime) || 0) / total;
    return Math.max(0, Math.min(100, Math.round(ratio * 100)));
}
/** 秒 -> mm:ss（超过 1 小时用 h:mm:ss）。 */
function formatTime(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
/**
 * 复制链接前的校验：必须是 https，且主机在白名单内。
 * 小程序不能拉起外部 App，这里只写剪贴板；白名单防止把任意链接塞进剪贴板。
 */
function isAllowedClipboardUrl(url, allowedHosts = platformHosts) {
    const value = String(url || '').trim();
    const matched = /^https:\/\/([^/?#]+)/i.exec(value);
    if (!matched)
        return false;
    const host = matched[1].toLowerCase().split(':')[0];
    return allowedHosts.some((item) => item.toLowerCase() === host);
}
/** 404 判定：接口返回空或 status=404 视为已下线（返回 true 时收窄为下线结构）。 */
function isOffline(payload) {
    if (!payload)
        return true;
    // 平台可能只回 status=404、只回 offline=true，或者直接回空对象，三种都算下线。
    const candidate = payload;
    return candidate.status === 404 || candidate.offline === true || !candidate.slug;
}

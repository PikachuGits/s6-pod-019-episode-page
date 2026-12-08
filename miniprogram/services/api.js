"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EPISODES = void 0;
exports.fetchEpisode = fetchEpisode;
exports.listEpisodes = listEpisodes;
const INTRO_TEXT = [
    '这一期我们请到的嘉宾，是把一间老厂房改造成会员空间的操盘手。他不谈流量，只谈一件事：怎么让一百家企业愿意在同一个屋檐下互相做生意。',
    '对话从「第一个月只有三家入驻」开始。他讲了怎么用一场四十人的闭门会换来第一批种子会员，也讲了哪些看起来热闹的活动其实一分钱转化都没有。',
    '中段我们把话题拉到组织能力：招商团队从三个人到十二个人，考核从签约面积改成续约率，中间踩过的坑包括提成规则改早了、客户画像做晚了、以及把「活动签到数」当成了核心指标。',
    '后半段是给同行的建议：先做一栋楼的样板，再复制；先把续约率做上去，再谈扩张；先让运营和招商共用一张表，再上系统。',
    '如果你正在做会员制空间、产业园区或者共享办公，这一期值得完整听完。文末有他给新入行者的三条清单。',
].join('\n\n');
const SHARED_CHAPTERS = [
    { start_sec: 0, title: '开场：为什么从老厂房开始' },
    { start_sec: 180, title: '第一个月只有三家入驻' },
    { start_sec: 420, title: '一场四十人的闭门会' },
    { start_sec: 660, title: '哪些活动其实没有转化' },
    { start_sec: 900, title: '招商团队从三人到十二人' },
    { start_sec: 1140, title: '考核从签约面积改成续约率' },
    { start_sec: 1380, title: '提成规则改早了' },
    { start_sec: 1620, title: '客户画像做晚了' },
    { start_sec: 1860, title: '别把签到数当核心指标' },
    { start_sec: 2100, title: '先做一栋楼的样板' },
    { start_sec: 2340, title: '给新入行者的三条清单' },
    { start_sec: 2580, title: '收尾与下期预告' },
];
exports.EPISODES = {
    'founder-ep-014': {
        slug: 'founder-ep-014',
        title: '把老厂房做成会员空间：一位操盘手的三年复盘',
        column: '创始人播客',
        published_at: '2026-11-18',
        duration_sec: 2700,
        is_sponsored: false,
        sponsor_disclosure: '',
        cover_url: '/assets/cover-014.png',
        play: { type: 'self_hosted', url: 'https://media.example.invalid/ep014.m4a' },
        intro_nodes: [{ type: 'text', text: INTRO_TEXT }],
        chapters: SHARED_CHAPTERS,
        guest: {
            name: '陈立（虚构）',
            title: '联合创始人',
            org: '某会员空间品牌（虚构）',
            avatar: '/assets/guest-01.png',
        },
        referral: { cta: '请平台引荐', target: 'guest:chen-li' },
        related: [
            { slug: 'founder-ep-013', title: '会员续约率从 62% 到 81% 的三步', cover_url: '/assets/cover-013.png' },
            { slug: 'founder-ep-011', title: '招商漏斗到底该看哪几个数', cover_url: '/assets/cover-011.png' },
            { slug: 'founder-ep-009', title: '小团队怎么做出会员愿意转发的活动', cover_url: '/assets/cover-009.png' },
        ],
        other_platforms: [
            { name: '小宇宙', url: 'https://example.invalid/xiaoyuzhou/ep014' },
            { name: '喜马拉雅', url: 'https://example.invalid/ximalaya/ep014' },
            { name: 'Apple Podcasts', url: 'https://example.invalid/apple/ep014' },
        ],
    },
    'founder-ep-015': {
        slug: 'founder-ep-015',
        title: '品牌联名怎么做才不算互相蹭流量（合作内容）',
        column: '创始人播客',
        published_at: '2026-11-25',
        duration_sec: 2400,
        is_sponsored: true,
        sponsor_disclosure: '本期由某空间服务商赞助播出，内容由栏目组独立制作。',
        cover_url: '/assets/cover-015.png',
        play: { type: 'external_embed', url: 'https://example.invalid/embed/ep015' },
        intro_nodes: [{ type: 'text', text: '这是一期合作内容。我们和赞助方一起聊了联名活动的三种常见结构，以及各自适合什么阶段的品牌。' }],
        chapters: SHARED_CHAPTERS.slice(0, 6),
        guest: { name: '林岚（虚构）', title: '品牌负责人', org: '某空间服务商（虚构）', avatar: '/assets/guest-02.png' },
        referral: { cta: '请平台引荐', target: 'guest:lin-lan' },
        related: [{ slug: 'founder-ep-014', title: '把老厂房做成会员空间', cover_url: '/assets/cover-014.png' }],
        other_platforms: [{ name: '小宇宙', url: 'https://example.invalid/xiaoyuzhou/ep015' }],
    },
};
/** 任意未知 slug 都按 404 处理，用于「节目已下线」场景。 */
function fetchEpisode(slug) {
    return new Promise((resolve) => {
        setTimeout(() => {
            const key = String(slug || '').trim();
            if (!key || !exports.EPISODES[key]) {
                resolve({ status: 404, slug: key, offline: true });
                return;
            }
            // 返回深拷贝，避免页面改到 mock 单例。
            resolve(JSON.parse(JSON.stringify(exports.EPISODES[key])));
        }, 30);
    });
}
function listEpisodes() {
    return Object.keys(exports.EPISODES).map((slug) => ({
        slug,
        title: exports.EPISODES[slug].title,
        cover_url: exports.EPISODES[slug].cover_url,
    }));
}

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Initialize SQLite database (data/deepread_vault.db) and readable JSON mirrors
(data/exports/*.json) for DeepRead Studio.

Copyright Hygiene:
- NEVER ingests or stores raw book body text.
- Only stores structured TOC metadata (titles, char counts, subheading indexes),
  concise factual notes, public external dossiers, media timelines, science
  mappings, and episode metadata.
"""

import json
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "data" / "deepread_vault.db"
EXPORT_DIR = ROOT / "data" / "exports"

# Optional local Mode-A TOC manifest (pass via env DEEPREAD_MANIFEST_PATH; never hardcode personal paths)
import os as _os
LOCAL_MANIFEST_PATH = Path(_os.environ["DEEPREAD_MANIFEST_PATH"]) if _os.environ.get("DEEPREAD_MANIFEST_PATH") else Path("__none__")


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


SCHEMA_SQL = """
DROP TABLE IF EXISTS episodes;
DROP TABLE IF EXISTS science_mappings;
DROP TABLE IF EXISTS public_media_timeline;
DROP TABLE IF EXISTS external_dossiers;
DROP TABLE IF EXISTS chapters;
DROP TABLE IF EXISTS books;

CREATE TABLE books (
    book_id TEXT PRIMARY KEY,
    title_original TEXT NOT NULL,
    title_zh TEXT NOT NULL,
    author TEXT NOT NULL,
    publisher TEXT NOT NULL,
    publish_year INTEGER NOT NULL,
    edition_note TEXT NOT NULL,
    language TEXT NOT NULL,
    input_mode TEXT NOT NULL,
    chapter_count INTEGER NOT NULL,
    subheading_count INTEGER NOT NULL,
    approx_chars INTEGER,
    fx_baseline TEXT NOT NULL,
    copyright_boundary TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE chapters (
    chapter_id TEXT PRIMARY KEY,
    book_id TEXT NOT NULL,
    seq_order INTEGER NOT NULL,
    title_original TEXT NOT NULL,
    title_zh TEXT NOT NULL,
    char_count INTEGER,
    subheading_count INTEGER NOT NULL DEFAULT 0,
    subheadings_json TEXT NOT NULL,
    factual_summary TEXT NOT NULL,
    key_anchors TEXT NOT NULL,
    FOREIGN KEY (book_id) REFERENCES books(book_id)
);

CREATE TABLE external_dossiers (
    dossier_id TEXT PRIMARY KEY,
    book_id TEXT NOT NULL,
    event_date TEXT NOT NULL,
    category TEXT NOT NULL,
    entity_name TEXT NOT NULL,
    amount_jpy_oku REAL,
    amount_tri_currency TEXT,
    source_authority TEXT NOT NULL,
    summary TEXT NOT NULL,
    cross_check_note TEXT NOT NULL,
    FOREIGN KEY (book_id) REFERENCES books(book_id)
);

CREATE TABLE public_media_timeline (
    event_id TEXT PRIMARY KEY,
    book_id TEXT NOT NULL,
    event_date TEXT NOT NULL,
    channel_or_outlet TEXT NOT NULL,
    topic TEXT NOT NULL,
    summary TEXT NOT NULL,
    controversy_or_impact TEXT NOT NULL,
    FOREIGN KEY (book_id) REFERENCES books(book_id)
);

CREATE TABLE science_mappings (
    mapping_id TEXT PRIMARY KEY,
    book_id TEXT NOT NULL,
    course_ref TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    concept_name TEXT NOT NULL,
    primary_literature TEXT NOT NULL,
    book_anchor_event TEXT NOT NULL,
    plain_mechanism TEXT NOT NULL,
    boundary_note TEXT NOT NULL,
    FOREIGN KEY (book_id) REFERENCES books(book_id)
);

CREATE TABLE episodes (
    episode_id TEXT PRIMARY KEY,
    book_group TEXT NOT NULL,
    ep_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    covered_chapters TEXT NOT NULL,
    linked_lessons TEXT NOT NULL,
    markdown_path TEXT NOT NULL,
    card_paths_json TEXT NOT NULL,
    summary TEXT NOT NULL,
    status TEXT NOT NULL
);
"""


BOOKS_SEED = [
    (
        "tokeru-2013",
        "熔ける 大王製紙前会長 井川意高の懺悔録 増補完全版",
        "《熔ける（增补完全版）》",
        "井川意高（Mototaka Ikawa）",
        "双叶社（2013.11 初版）/ 幻冬舍文库（2017 增补完全版）",
        2013,
        "双叶社初版 10 章 + 幻冬舍文库特别增补《出所》，共 11 章、115 个小标题",
        "ja",
        "Mode A（本地电子原书按章核验 + 严禁版权正文入库）",
        11,
        115,
        141016,
        "1 美元 = 80 日元 = 6.8 人民币",
        "严格版权隔离：仅收录结构化目录小标题、字数统计、提炼事实笔记与外部公开档案，绝不收录原书文件或大段版权正文。",
    ),
    (
        "tokeru-futatabi-2022",
        "熔ける 再び そして会社も失った",
        "《熔ける 再び（然后连公司也失去了）》",
        "井川意高（Mototaka Ikawa）",
        "幻冬舍",
        2022,
        "全书 8 章（序章《賭場》+ 第 1～7 章），记录出狱复赌与大王制纸去创业家内斗",
        "ja",
        "Mode B（一手日文目录、法院判决、财经档案与公开采访交叉核验）",
        8,
        0,
        None,
        "1 美元 = 80 日元 = 6.8 人民币",
        "严格版权隔离与事实分层：仅收录公开章目、经外部报道/司法卷宗核验的事实摘要，绝不编造引号对话。",
    ),
]


# Fallback structured TOC metadata mirrored from manifest.json (headings & counts ONLY, zero copyrighted text)
TOKERU_CHAPTER_META = [
    {
        "idx": 0,
        "title": "序章　灼熱",
        "title_zh": "序章：灼热",
        "chars": 3287,
        "subs": [],
        "summary": "以喜连川社会复归促进中心（刑务所）与 106.8 亿日元（=1.335 亿美元=9.08 亿人民币）丑闻回望开场，直面自己从大王制纸掌门跌落为受刑者的心理温度差。",
        "anchors": "喜连川刑务所;106.8亿日元;狱中自白开篇",
    },
    {
        "idx": 1,
        "title": "第一章　極限",
        "title_zh": "第一章：极限",
        "chars": 10762,
        "subs": [
            "「マリーナ・ベイ・サンズ」で開いた地獄の釜の蓋",
            "マカオからシンガポールへの魔の転戦",
            "「ジャンケット」という便利なシステム",
            "ロールスロイスの迎車とＶＩＰルームへの招待",
            "書類へのサインだけで得られた利子ゼロの借金１億円",
            "地獄と天国を行き来する「マジック・モーメント」",
            "神のみぞ知るギャンブルの「揺らぎの法則」",
        ],
        "summary": "记录 2011 年转战新加坡滨海湾金沙 VIP 厅后单手限红翻倍、叠码仔（Junket）提供劳斯莱斯接送与签字即得 1 亿日元（=125 万美元=850 万人民币）零息 Marker 授信，以及在极限高额桌体会到的所谓“魔力瞬间”和“波动规律”错觉。",
        "anchors": "滨海湾金沙;澳门转战新加坡;叠码仔;1亿日元零息Marker;3900万日元单手上限",
    },
    {
        "idx": 2,
        "title": "第二章　追憶",
        "title_zh": "第二章：追忆",
        "chars": 15718,
        "subs": [
            "１２００坪の屋敷で暮らした少年時代",
            "第１次オイルショックという運命のいたずら",
            "好きになれなかった故郷から東京へ脱出",
            "都会っ子と田舎っぺのギャップ",
            "ゴルフクラブを振り上げる父のスパルタ鬼教育",
            "瞬間湯沸かし器の父から喰らった往復ビンタ",
            "インベーダーゲームと映画研究会",
            "筑駒時代に生まれた私のプラグマティズム",
            "筑波大学附属駒場高校から東京大学へ",
            "東大・五月祭で出会った元妻との初恋",
            "ＢＭＷ６３５を乗り回した東大生時代",
            "反面教師として突き放していた父親像",
            "「井川兄弟はいつも本当に仲がいいね」",
            "「創業家の会社は３代目までしかもたない」",
        ],
        "summary": "回溯爱媛 1200 坪豪宅童年、第一次石油危机冲击、暴脾气父亲井川高雄的高压斯巴达管教，以及转学东京后考入筑波大学附属驹场中学与东京大学法学部、驾驶 BMW 635 的精英青年时代，同时埋下“创业家族传不过三代”的伏笔。",
        "anchors": "1200坪豪宅;井川高雄斯巴达管教;筑驹;东大法学部;BMW635;富不过三代",
    },
    {
        "idx": 3,
        "title": "第三章　邁進",
        "title_zh": "第三章：迈进",
        "chars": 16010,
        "subs": [
            "50万坪の敷地と１台３００億円の巨大設備",
            "「１メートルの落下が『一命取る』」",
            "世界最大規模の工場でつかんだ現場感覚",
            "借金９００億円の赤字子会社に放りこまれた27歳",
            "「銀行は雨の日になると傘を取りあげてしまう」",
            "都市銀行副頭取との丁々発止",
            "倒産企業にトラックで乗りこむ",
            "少子化時代に紙オムツ事業が生き残る道",
            "競合他社との戦いに負け続ける敗北主義",
            "大正製薬と永谷園のリーダーから学んだ経営哲学",
            "夢の中でもユニ・チャーム社長と客の奪い合い",
            "浪花節と言い訳はビジネスマンには必要ない",
            "サービス残業を「闇残業」とネーミング改革",
        ],
        "summary": "记录进三岛 50 万坪世界级工厂（单台抄纸机 300 亿日元 = 3.75 亿美元 = 25.5 亿人民币）打磨现场感，27 岁接手负债 900 亿日元（=11.25 亿美元=76.5 亿人民币）的赤字子公司并硬扛银行抽贷翻盘，主导纸尿裤业务与尤妮佳正面搏杀并整改“黑加班”，彻底打破“草包富二代”刻板印象。",
        "anchors": "三岛工厂;300亿日元抄纸机;27岁救活900亿赤字子公司;尤妮佳竞争;黑加班改革",
    },
    {
        "idx": 4,
        "title": "第四章　君臨",
        "title_zh": "第四章：君临",
        "chars": 12608,
        "subs": [
            "王子製紙による日本初の敵対的ＴＯＢ",
            "ホワイトナイトの登場",
            "井川家３代目の社長に任命された42歳の春",
            "社長就任およそ１年後に起きたリーマン・ショックの悪夢",
            "危機を好機に変えるための構造転換",
            "経営者として心がけた「５Ｗ１Ｈ」ならぬ「５Ｗ２Ｈ」",
            "美辞麗句の会議は百害あって一利なし",
            "父と一致していた仕事の必要条件と十分条件",
            "小隊長１人と隊員５人の小単位ユニット",
            "概念論と抽象論、根性論と精神論の弊害",
            "佐光正義社長による大王製紙の舵取り",
        ],
        "summary": "记录 2006 年王子制纸对北越制纸发起敌意收购时大王制纸出手阻击的历史渊源、42 岁接任社长并挺过 2008 年雷曼危机、推行 5W2H 与 6 人小队务实管理，以及 2011 年初把社长位置交棒给佐光正义（当时在初版里仍给予正面评价，与续篇彻底决裂形成鲜明对照）。",
        "anchors": "2006王子敌意TOB;北越渊源;42岁任社长;雷曼危机;5W2H;佐光正义交棒",
    },
    {
        "idx": 5,
        "title": "第五章　疼き",
        "title_zh": "第五章：疼き（躁动与悸动）",
        "chars": 17231,
        "subs": [
            "大学１年生の新歓コンパで急性アルコール中毒に",
            "酔いつぶれた息子を背負ってくれた父・髙雄",
            "名だたる経営者たちとの華麗なる交遊",
            "新橋の名店「京味」に小学生のころから通い詰める",
            "祇園の街で舞妓・芸妓との「箸紙とり」と野球拳",
            "10代の宮沢りえさんが発した衝撃の一言",
            "東尾修さんと二谷友里恵さんとのテキーラ一気飲み対決",
            "噂になった女性有名人との本当の仲",
            "ほしのあきさんにどんと贈った高級ティッシュ",
            "女優の岩佐真悠子さんと元モー娘。の紺野あさ美さん",
            "国民的女性アイドルグループのメンバー２人に夜の街で遭遇",
            "歌舞伎役者・市川海老蔵さんとの出会い",
            "ジャニーズアイドルたちの意外な素顔",
            "寝耳に水の関東連合との「親密交際報道」",
            "ホリエモンから東京拘置所に届いた真心の座布団",
        ],
        "summary": "展露井川从小出入顶级料亭“京味”、祇园豪游、纵横财经与演艺圈社交场的生活轨迹，呈现出早熟享乐脱敏的心理底色；澄清“关东联合”传闻，并记述入狱东京拘置所后收到堀江贵文寄来座垫的义气往事。",
        "anchors": "京味;祇园豪游;享乐脱敏;演艺圈交游;关东联合辟谣;堀江贵文拘置所座垫",
    },
    {
        "idx": 6,
        "title": "第六章　放熱",
        "title_zh": "第六章：放热",
        "chars": 14828,
        "subs": [
            "小学４年生から始めた１０００点１００円の家族麻雀",
            "昼休みにクラスメイトと雀卓を囲んだ筑駒中学時代",
            "オーストラリア・ゴールドコーストのカジノでデビュー",
            "定石と流れのブラックジャック、偶然性のバカラ",
            "１００万円が２０００万円に化けた瞬間",
            "ラスベガスで失ったアブク銭のような４０００万円",
            "「ウィン・マカオ」に足を踏み入れた日",
            "ジャンケットが誘うＶＩＰルームの罠",
            "コンシェルジュとカネ貸しを兼ねるジャンケット",
            "大勝負の前に習慣づけていた斎戒沐浴",
            "アメックスのブラックカードがもつ威力",
            "ギャンブラーの魔窟＝質屋",
            "ロレックス10個でつくった軍資金１３５０万円",
            "３０００万円超の大勝ちで質屋のロレックスを回収",
            "無用の長物となったアメックスのチタンカード",
        ],
        "summary": "完整串联赌注五级跃升链：小学四年级 100 日元家族麻将 → 澳洲黄金海岸 100 万变 2000 万日元（=25 万美元=170 万人民币）的毒甜头 → 拉斯维加斯输 4000 万日元 → 永利澳门 VIP 厅 → 当掉 10 块劳力士筹 1350 万日元却意外赢回 3000 万日元，最终连运通百夫长黑卡都显得杯水车薪。",
        "anchors": "100日元家族麻将;澳洲100万变2000万;拉斯维加斯4000万;永利澳门;当10块劳力士赢3000万;运通黑卡变废铁",
    },
    {
        "idx": 7,
        "title": "第七章　熔解",
        "title_zh": "第七章：熔解",
        "chars": 16481,
        "subs": [
            "子会社７社からの資金調達が始まる",
            "総額１０６億８０００万円の借り入れ金",
            "「運転資金」と「余裕資金」の分水嶺",
            "電話一本で振り込まれ続けた無担保の借金群",
            "経営者としての本分を忘れてしまっていた私",
            "父・髙雄が事前に察知していた巨額借り入れ事件",
            "カネの貸し借りは人間関係を破綻させる",
            "全日空ホテルと帝国ホテルを行き来した検察の取り調べ",
            "「エリエール レディスオープン」の直後に執行された逮捕状",
            "「井川さん、あなたはホモには興味がありますか」",
            "林間学校のごとく穏やかな拘置所生活",
            "敢えて拒否した「取り調べの可視化」",
            "「大物政治家への裏献金疑惑」に答える",
            "トイプードルの値段にまでこだわる検察の執念",
            "１０６億８０００万円の借り入れ金と保釈金３億円",
        ],
        "summary": "全书最关键转折：自白 2009 年秋天原本已经把此前亏损全部赢回打平，因未收手而在 2010 年开始以“余裕资金”自我麻痹，一通电话无担保抽走 7 家子公司 106.8 亿日元（=1.335 亿美元=9.08 亿人民币）；详述父亲提前察觉、女子高尔夫赛后被捕、东京地检特搜部讯问与 3 亿日元（=375 万美元=2550 万人民币）保释金。",
        "anchors": "2009年秋天曾全回本;余裕资金自欺;7家子公司106.8亿;电话无担保放款;特搜部逮捕;3亿保释金",
    },
    {
        "idx": 8,
        "title": "第八章　灰燼",
        "title_zh": "第八章：灰烬",
        "chars": 16925,
        "subs": [
            "懲役４年の実刑判決",
            "ポーカーフェイスと直立不動の東京地裁",
            "大物政治家からかかってきた一本の電話",
            "ノンフィクション作家・佐野眞一氏によるデタラメな報道",
            "「井川家のコンプレックス」なる妄想",
            "『週刊現代』の張りこみ記者を一喝した深夜３時",
            "ギャンブルに向いている人、向いていない人",
            "アルコール依存症とギャンブル依存症",
            "ギャンブルが好きでたまらなかった",
            "創業者・井川家から独立した大王製紙",
            "「10人の味方をつくるよりも１人の敵をつくるな」",
        ],
        "summary": "记述东京地裁一审判处 4 年实刑、批驳作家佐野真一与周刊的捕风捉影、直白剖白自己对赌博的真实迷恋与成瘾认知，并面对大王制纸逐步脱离创业家族井川家的现实，留下“宁可少交十个朋友，莫要树一个敌人”的反思。",
        "anchors": "4年实刑判决;反驳佐野真一;赌博成瘾自剖;大王制纸脱创业家;莫树一敌",
    },
    {
        "idx": 9,
        "title": "終章　下獄",
        "title_zh": "终章：下狱",
        "chars": 1057,
        "subs": [],
        "summary": "最高裁判所驳回上诉后准备入狱服刑的简短收束，回顾 106.8 亿日元风波给家族与公司留下的废墟。",
        "anchors": "最高裁定谳;下狱服刑",
    },
    {
        "idx": 10,
        "title": "文庫特別書き下ろし　出所",
        "title_zh": "文库特别增补：出所",
        "chars": 16109,
        "subs": [
            "刑務所でいきなり喰らった「懲罰」という洗礼",
            "「図書工場」で朝から晩まで本や雑誌に触れていた日々",
            "緑色のレバーを食べさせられる地獄の食生活",
            "喜連川刑務所で出会った経済犯と知能犯",
            "「仮釈放式」のリハーサルに臨んだ出所カウントダウンの日",
            "喜連川刑務所で最後に書いた感想文",
            "シャバで初めて口にした焼き肉とシャンパン「クリスタル」",
            "私が生まれた年に作られた至高のワイン　ＤＲＣ「グラン・エシェゾー」",
            "「坊主麻雀」でホリエモン＆サイバーエージェント藤田晋と対戦しよう",
            "朝日新聞「天声人語」によるカジノ法案反対論",
            "カジノよりはるかに悪どいパチンコと競馬と宝くじ",
            "「ザラ場」とＶＩＰルーム",
            "億単位の負けを外国人観光客から確実に取り立てるノウハウ",
            "「石橋を叩いて渡らない」人生",
        ],
        "summary": "文库版新增核心章节：详述喜连川刑务所 3 年 2 个月服刑生活（囚号 2815 听到数字仍本能算百家乐点数、入狱初遭惩罚、图书工厂检阅书页、瘦 14 公斤）、2016.12.14 假释出狱享水晶香槟与 1964 年 DRC 红酒、出狱同日深夜日本通过赌场法案，以及对帕青哥/彩票抽水与日本赌场立法的犀利点评。",
        "anchors": "喜连川刑务所;囚号2815算百家乐;图书工厂;瘦14kg;2016.12.14出狱同夜赌场法案;帕青哥与赌场对比",
    },
]


TOKERU_FUTATABI_CHAPTERS = [
    (
        "tokeru-futatabi-2022",
        0,
        "序章　賭場",
        "序章：赌场",
        "2018 年 6 月出狱并满刑后，井川手提 3000 万日元（=37.5 万美元=255 万人民币）现金重返韩国首尔华克山庄 VIP 厅，4 天连胜狂翻 30 倍打到 9 亿日元（=1125 万美元=7650 万人民币），彻底打破外界以为坐牢就能戒赌的想象。",
        "2018.06;首尔华克山庄;3000万变9亿日元;出狱复赌",
    ),
    (
        "tokeru-futatabi-2022",
        1,
        "第1章　懲役",
        "第 1 章：惩役",
        "补充披露 PFI 民企合营喜连川监狱里的荒诞细节（味噌汤兑稀、因洗毛巾被判惩罚延误半年晋级，出狱前却改规允许洗），展现高压官僚规训如何无法真正改造奖赏回路。",
        "PFI民企监狱;洗毛巾惩罚;晋级延误半年",
    ),
    (
        "tokeru-futatabi-2022",
        2,
        "第2章　出獄",
        "第 2 章：出狱",
        "记录 2016 年 12 月假释至 2017 年 10 月满刑期间重返社会后的巨大地位落差，以及大王制纸内部早已暗流涌动的彻底去创业家清洗局势。",
        "2016.12假释;2017.10满刑;社会落差;去创业家暗流",
    ),
    (
        "tokeru-futatabi-2022",
        3,
        "第3章　鉄火",
        "第 3 章：铁火",
        "记录首尔赢到 9 亿日元后妄想一口气冲到 100 亿日元，连续死磕一个月惨败并在极端透支下迎来“饱和消退”，憋了四年的赌瘾反而在妄念破灭后突然冷却。",
        "9亿冲100亿失败;连战1个月;饱和消退",
    ),
    (
        "tokeru-futatabi-2022",
        4,
        "第4章　蕩尽",
        "第 4 章：荡尽",
        "回望百亿豪赌如何把家族数十年积累的筹码与大王制纸核心股权一步步推进不可逆的深渊，现金输完还能再赚，控股权一旦脱手便永无翻盘可能。",
        "股权抛售还债;不可逆损失;遍历性吸收壁",
    ),
    (
        "tokeru-futatabi-2022",
        5,
        "第5章　暴君",
        "第 5 章：暴君",
        "正面刻画新任社长佐光正义借特别调查委员会报告铁腕清除井川家族势力的过程，以及昔日亲密旧部与倒戈亲弟井川俊高站队对立面的残酷现实。",
        "佐光正义;脱创业家清洗;井川俊高倒戈;解任顾问",
    ),
    (
        "tokeru-futatabi-2022",
        6,
        "第6章　修羅",
        "第 6 章：修罗",
        "拆解 2012 年北越纪州制纸吃下大王股份至近 20% 成为第一大股东、2015 年 9 月佐光突袭发行 300 亿日元可转债（CB）稀释股权、以及 2015～2018 年北越索赔 88 亿日元诉讼大战。",
        "北越持股近20%;2015.09发行300亿CB;北越88亿诉讼;2018.09.20东京地裁一审",
    ),
    (
        "tokeru-futatabi-2022",
        7,
        "第7章　回向",
        "第 7 章：回向",
        "全书最沉重收尾：2019 年 9 月 19 日中兴之祖老父井川高雄 82 岁含恨离世；2021 年 9 月三回忌后母亲在书房遗物里发现大量手写绝笔字条，留下誓与佐光同归于尽的怨恨。",
        "2019.09.19井川高雄82岁离世;2021.09书房绝笔字条;家族帝国落幕",
    ),
]


EXTERNAL_DOSSIERS_SEED = [
    (
        "DOS-SUB-01",
        "tokeru-2013",
        "2011-10-27",
        "特别调查委员会分项账单",
        "エリエールペーパーテック（爱璐儿 PaperTech）",
        27.5,
        "27.5亿日元（=3437.5万美元=2.34亿人民币）",
        "2011.10.27 大王制纸特别调查委员会官方调查报告",
        "7 家连结子公司中被违规拆借金额最高的一家，单独承担 27.5 亿日元抽血。",
        "原书只泛谈 7 家子公司合计 106.8 亿，外部调查报告精确拆出了每一笔流向与公司主体。",
    ),
    (
        "DOS-SUB-02",
        "tokeru-2013",
        "2011-10-27",
        "特别调查委员会分项账单",
        "ダイオーペーパーコンバーティング（纸尿裤等加工子公司）",
        24.5,
        "24.5亿日元（=3062.5万美元=2.08亿人民币）",
        "2011.10.27 大王制纸特别调查委员会官方调查报告",
        "位居第二大抽血来源，累计向井川意高拆出 24.5 亿日元。",
        "纸尿裤正是井川年轻时亲手打赢尤妮佳、最引以为傲的拳头业务，最终反被用来填补赌洞。",
    ),
    (
        "DOS-SUB-03",
        "tokeru-2013",
        "2011-10-27",
        "特别调查委员会分项账单",
        "大宮製紙（家庭用纸子公司）",
        22.8,
        "22.8亿日元（=2850万美元=1.94亿人民币）",
        "2011.10.27 大王制纸特别调查委员会官方调查报告",
        "位居第三大抽血来源，累计拆出 22.8 亿日元。",
        "仅前三家子公司就贡献了 74.8 亿日元，占 106.8 亿总额的 70.0%。",
    ),
    (
        "DOS-SUB-04",
        "tokeru-2013",
        "2011-10-27",
        "特别调查委员会分项账单",
        "いわき大王製紙（福岛磐城，经父亲关联公司爱璐儿商工迂回）",
        22.5,
        "22.5亿日元（=2812.5万美元=1.91亿人民币）",
        "2011.10.27 大王制纸特别调查委员会官方调查报告",
        "累计拆出 22.5 亿日元，部分资金经由家族关联公司“爱璐儿商工”迂回划转。",
        "迂回路径证明并非单纯“临时周转”，而存在刻意规避集团常规审计视线的操作。",
    ),
    (
        "DOS-SUB-05",
        "tokeru-2013",
        "2011-10-27",
        "特别调查委员会分项账单",
        "エリエールテクセル（不干胶特种纸子公司）",
        5.5,
        "5.5亿日元（=687.5万美元=4675万人民币）",
        "2011.10.27 大王制纸特别调查委员会官方调查报告",
        "累计拆出 5.5 亿日元无担保个人借款。",
        "连体量较小的特种纸子公司也被直接打电话抽血，反映集团内控全面失效。",
    ),
    (
        "DOS-SUB-06",
        "tokeru-2013",
        "2011-09-07",
        "特别调查委员会分项账单",
        "赤平製紙（北海道子公司 · 事发引爆点）",
        3.0,
        "3.0亿日元（=375万美元=2550万人民币）",
        "2011.10.27 大王制纸特别调查委员会官方调查报告",
        "2011 年 9 月 6 日最后一笔借款落地后，次日（9 月 7 日）赤平制纸 3.0 亿日元异常汇款引爆全案调查。",
        "大公司倒下往往不是败在最大的 27.5 亿，而是败在最后一根 3.0 亿的导火索。",
    ),
    (
        "DOS-SUB-07",
        "tokeru-2013",
        "2011-10-27",
        "特别调查委员会分项账单",
        "富士ペーパーサプライ（家庭纸加工子公司）",
        1.0,
        "1.0亿日元（=125万美元=850万人民币）",
        "2011.10.27 大王制纸特别调查委员会官方调查报告",
        "7 家子公司中拆借额最小的一家，共计 1.0 亿日元。",
        "7 家分项精确加总：27.5 + 24.5 + 22.8 + 22.5 + 5.5 + 3.0 + 1.0 = 106.8 亿日元，分毫不差。",
    ),
    (
        "DOS-LEDGER-TOTAL",
        "tokeru-2013",
        "2011-10-27",
        "四套资金口径总对账",
        "大王制纸 26 次累计拆借 vs 已还 vs 未还余额",
        106.8,
        "累计 106.8亿日元（=1.335亿美元=9.08亿人民币）｜已还 47.5亿（含29亿抵股，=5937.5万美元=4.04亿人民币）｜未还 59.3亿（=7412.5万美元=5.04亿人民币）",
        "2011.10.27 大王制纸特别调查委员会报告",
        "2010 年 5 月 12 日至 2011 年 9 月 6 日共 26 次违规拆借合计 106.8 亿日元；事发前已还 47.5 亿日元（含约 29 亿日元以股票等资产抵债），报告确认未还本金残高 59.3 亿日元。",
        "明确校准并纠偏早期二手资料常见的“59.8 亿”误传，同时定性大王制纸存在“创业家独裁风土”，为后续去创业家埋下法理依据。",
    ),
    (
        "DOS-CRIMINAL-2011",
        "tokeru-2013",
        "2011-11-22",
        "司法起诉与量刑",
        "东京地检特搜部 · 会社法特别背任罪案",
        55.3,
        "刑事告发 85.8亿日元（=1.073亿美元=7.29亿人民币）｜正式起诉 55.3亿日元（=6912.5万美元=4.70亿人民币）｜保释金 3.0亿日元（=375万美元=2550万人民币）",
        "东京地检特搜部起诉书 / 东京地裁 2012.10 一审判决 / 最高裁 2013 驳回上诉裁定",
        "大王制纸向检方刑事告发 85.8 亿日元，特搜部逮捕后以会社法特别背任罪正式起诉 55.3 亿日元；井川交纳 3 亿日元保释金，一审前基本赔清仍被判 4 年实刑并经最高裁定谳。",
        "即便个人与家族砸锅卖铁填平了本金，动用上市公司子公司资金仍触碰刑法红线，赔钱不能免刑。",
    ),
    (
        "DOS-HOKUETSU-2012",
        "tokeru-futatabi-2022",
        "2012-08-01",
        "股权格局巨变",
        "北越纪州制纸（现北越 Corp）晋升大王制纸第一大股东",
        None,
        "持股比例攀升至近 20%（约 19.6%）",
        "日本金融厅 EDINET 大量保有报告书 / 日本经济新闻公开报道",
        "井川家族被迫抛股还债后，2006 年曾受大王制纸阻击王子敌意 TOB 救命之恩的北越纪州制纸反手吃下创业家大王股份，持股近 20% 成为第一大股东。",
        "典型的商业命运回旋镖：当年救下来的盟友，6 年后反手接盘了创业家族的话语权。",
    ),
    (
        "DOS-CB-2015",
        "tokeru-futatabi-2022",
        "2015-09-01",
        "资本攻防与诉讼",
        "佐光正义发行 300 亿日元 CB 稀释北越 × 北越 88 亿索赔诉讼",
        300.0,
        "发行 CB 300亿日元（=3.75亿美元=25.5亿人民币）｜北越索赔 88亿日元（=1.10亿美元=7.48亿人民币）",
        "大王制纸适时披露公告 / 2015.12 东京地裁诉状公开报道",
        "2015 年 9 月佐光正义主导大王制纸突袭发行 300 亿日元海外可转债（CB），大幅稀释北越持股比例；2015 年 12 月北越起诉佐光等 13 名董事损害股东利益并索赔 88 亿日元。",
        "佐光管理层借“去创业家”完成了对资本防线的重构，创业家族则彻底沦为旁观者。",
    ),
    (
        "DOS-COURT-2018",
        "tokeru-futatabi-2022",
        "2018-09-20",
        "商事司法终局",
        "大王 CB 诉讼：东京地裁→高裁→最高裁终审维持北越败诉",
        88.0,
        "涉案索赔额 88亿日元（=1.10亿美元=7.48亿人民币）",
        "2018.09.20 东京地方裁判所判决 / 东京高裁及最高裁终审公开档案",
        "东京地裁（大竹昭彦审判长）一审认定 300 亿日元 CB 发行定价经客观算定具备合理性，全面驳回北越 88 亿日元索赔；2018.10 北越上诉东京高裁仍败诉，最高裁不受理上告，大王现管理层终审全面胜诉。",
        "此案成为日本《公司法》有利发行认定的标志性判例，也彻底宣告大王纸业告别井川创业家族时代。",
    ),
    (
        "DOS-FAMILY-2019",
        "tokeru-futatabi-2022",
        "2019-09-19",
        "家族遗闻与尾声",
        "井川髙雄 82 岁离世 × 2021.09 书房绝笔字条",
        None,
        "无直接金额（涉三代控股权丧失）",
        "公开讣告 × 《熔ける 再び》第 7 章《回向》记述",
        "大王制纸“中兴之祖”井川髙雄遭解任顾问职后于 2019 年 9 月 19 日含恨离世（享年 82 岁）；2021 年 9 月三回忌后，母亲在书房遗物中发现大量手写绝笔字条，写下“就算和佐光同归于尽也在所不惜”的恨言。",
        "给全书补上了最残酷的亲情注脚：输掉的不仅是账面资金，更是父亲一生心血与家族尊严。",
    ),
    (
        "DOS-MIZUHARA-2025",
        "tokeru-futatabi-2022",
        "2025-02-06",
        "跨案法医对照",
        "水原一平非法挪用大谷翔平账户案（美国联邦地院宣判）",
        None,
        "挪用约 1,700 万美元（2024 当时约 24–26 亿日元=1.22 亿人民币；按本书 1:80 基准约 13.6 亿日元=1.156 亿人民币）",
        "美国加州联邦地方法院判决 / 2024 集英社在线《熔ける その後》井川专访",
        "大谷翔平前翻译水原一平因体育博彩欠下巨额赊账，非法转走约 1,700 万美元，2025 年 2 月被判 4 年 9 个月（57 个月）联邦实刑及全额赔偿；井川在集英社在线点评称其落入了“先借来翻本填窟窿”的同款赌徒自欺。",
        "与大王案隔着 13 年形成惊人结构镜像：身份信任变成零摩擦提款机，赊账消除支付痛感。",
    ),
    (
        "DOS-WALLSTREET-PARALLELS",
        "tokeru-futatabi-2022",
        "2024-11-20",
        "跨案法医对照",
        "巴林银行尼克·里森（1995）× Archegos 比尔·黄（2021—2024）",
        None,
        "里森亏空 8.27 亿英镑（≈13 亿美元=88.4 亿人民币）｜比尔·黄暗堆约 1,600 亿美元 TRS 杠杆致大行亏超 90–100 亿美元",
        "英国/新加坡金融史档案 / 2024.11.20 美国纽约南区联邦地院判决",
        "里森兼任交易与清算主管用 88888 账户藏亏损毁掉 233 年巴林银行（获刑 6 年半）；比尔·黄用 TRS 绕过披露爆仓并于 2024.11.20 被判 18 年重刑。",
        "证明高智商精英在华尔街衍生品杠杆与澳门 VIP 牌桌上烧的是同一套多巴胺、全能幻觉与追损回路。",
    ),
]


PUBLIC_MEDIA_SEED = [
    (
        "MED-2013-11",
        "tokeru-2013",
        "2013-11-15",
        "双叶社 / 日本出版界",
        "《熔ける》初版发售并畅销 15 万册",
        "井川意高入狱前抢先出版自白录，直白描写豪赌与家族企业内情，初版销量迅速突破 15 万册，打破日本财界丑闻当事人保持沉默的惯例。",
        "引发日本财经界、出版界与大王制纸现经营层的强烈震动。",
    ),
    (
        "MED-2016-12",
        "tokeru-2013",
        "2016-12-14",
        "日本国会 / 综合媒体报道",
        "假释出狱同日深夜日本通过 IR 赌场法案",
        "井川在喜连川刑务所服刑 3 年 2 个月（囚号 2815，体重瘦 14 公斤）后于 2016 年 12 月 14 日假释出狱；当天深夜日本国会正式通过 IR 综合度假区（赌场）推进法案。",
        "堪称现实荒诞喜剧，成为后来井川评论日本赌场政策的标志性履历背景。",
    ),
    (
        "MED-2017-10",
        "tokeru-2013",
        "2017-10-01",
        "幻冬舍文库",
        "刑满释放与《熔ける 増補完全版》面世",
        "假释期满恢复完全自由身，幻冬舍推出带特别增补章《出所》的文库完全版，公开喜连川监狱与囚号 2815 的真实细节。",
        "让该书成为长销纪实经典，奠定井川后续写作与公共发声基础。",
    ),
    (
        "MED-2018-06",
        "tokeru-futatabi-2022",
        "2018-06-01",
        "首尔华克山庄 / 《熔ける 再び》公开自述",
        "出狱复赌：3000 万日元 4 天翻到 9 亿日元",
        "手提 3000 万日元（=37.5 万美元=255 万人民币）现金赴韩国首尔华克山庄，4 天连胜翻 30 倍打到 9 亿日元（=1125 万美元=7650 万人民币），随后连战一个月试图冲 100 亿失败并透支冷却。",
        "以极端个案印证成瘾心理学中的渴求潜伏与饱和消退现象。",
    ),
    (
        "MED-2018-12",
        "tokeru-2013",
        "2018-12-01",
        "幻冬舍 / 对谈合著",
        "与堀江贵文合著《東大から刑務所へ》",
        "同为东大出身、同入东京拘置所并服实刑的井川意高与堀江贵文联名推出对谈书《東大から刑務所へ》，回顾两人在拘置所赠座垫结下的交情并大谈日本司法与商界。",
        "两人当时互称盟友，为 2024～2025 年的公开网络决裂埋下强烈对比。",
    ),
    (
        "MED-2022-06",
        "tokeru-futatabi-2022",
        "2022-06-01",
        "幻冬舍",
        "出版续篇《熔ける 再び そして会社も失った》",
        "在父亲离世与三回忌遗物曝光后推出续篇，正面披露出狱复赌真相、佐光政变与家族彻底失权的血腥始末。",
        "口碑与关注度再度拉高，正式开启井川向全职自媒体转型的拐点。",
    ),
    (
        "MED-2023-YT",
        "tokeru-futatabi-2022",
        "2023-08-01",
        "YouTube「井川意高が熔ける日本を斬る」/「政経電論TV」",
        "转型爆款财经政论 YouTuber",
        "开设个人频道「井川意高が熔ける日本を斬る」，并成为「政経電論TV」核心固定嘉宾，凭“大王制纸前会长 + 前科受刑者 + 东大法学部”的罕见标签快速积累高黏性观众。",
        "单期评论视频频频收获数十万至百万播放，商业变现与公共影响力反超纸媒时期。",
    ),
    (
        "MED-2024-NICO",
        "tokeru-futatabi-2022",
        "2024-03-01",
        "Niconico 频道 / 会员制社群「井川塾」",
        "上线付费订阅频道与「井川塾」",
        "在 Niconico 搭建付费会员直播频道，并推出收费社群「井川塾」，定期讲授企业经营、日本政商内幕与赌桌人性。",
        "形成“免费 YouTube 流量 + 付费 Niconico/井川塾会员”的变现路径。",
    ),
    (
        "MED-2024-IR",
        "tokeru-futatabi-2022",
        "2024-07-01",
        "公开视频访谈 / 媒体专栏",
        "就大阪 IR 综合度假区（赌场）项目频频发声",
        "以亲历澳门与新加坡 VIP 厅的资深豪客视角点评大阪 IR 赌场规划，直言日本本土帕青哥、赛马和彩票对普通民众的抽水更隐蔽，同时质疑日本 IR 在税制与吸引海外豪客上的制度短板。",
        "因其本人即日本最知名赌债丑闻主角，相关言论每每引发激烈两极讨论。",
    ),
    (
        "MED-2023-BOOKS",
        "tokeru-futatabi-2022",
        "2023-04-12",
        "幻冬舍单行本 / 政经评论出版",
        "接连推出《熔ける日本の会社》与合著《自民崩壊 2.8》",
        "继《熔ける 再び》后，2023 年 4 月出版《熔ける日本の会社》，2024 年 3 月与高须克弥合著《自民崩壊 2.8》，将个人财阀见闻与政商批判转化为持续畅销书系。",
        "标志着其内容定位从“赌徒忏悔”全面扩展至日本企业治理与政经时评。",
    ),
    (
        "MED-2024-CYZO-SHUEISHA",
        "tokeru-futatabi-2022",
        "2024-05-01",
        "月刊《Cyzo》/ 集英社在线（集英社オンライン）",
        "开设《天上夜想曲》夜世界专栏，并借水原一平案复盘《熔ける その後》",
        "长期在月刊《Cyzo》连载专栏《井川意高の天上夜想曲》；2024 年在集英社在线推出 3 篇系列长访谈《熔ける その後》，对比大谷翔平前翻译水原一平非法赌博案与自己当年 106.8 亿的失控心理。",
        "使“百亿赌徒视角剖析他人失控”成为日本财经媒体的高频话题模板。",
    ),
    (
        "MED-2025-OTSUBAKI",
        "tokeru-futatabi-2022",
        "2025-06-01",
        "东京地方法院民事判决 / X 平台",
        "X 平台辱骂社民党参议员大椿裕子构成名誉侵权，判赔 55 万日元",
        "因在 X 平台发表针对社民党参议员大椿裕子的过激辱骂贴文，东京地裁裁定构成名誉毁损，判令赔偿 55 万日元（=6,875 美元=4.68 万人民币）并删除相关贴文。",
        "成为其高强度社交媒体输出触发司法红线的标志性案例。",
    ),
    (
        "MED-2025-HORIE",
        "tokeru-futatabi-2022",
        "2025-10-21",
        "X（原 Twitter）公开舆论场",
        "因外资购地与入境游客议题，与昔日狱友堀江贵文在 X 公开决裂",
        "与当年在东京拘置所第一时间寄送厚坐垫、还合著《東大から刑務所へ》的昔日密友堀江贵文，因外资收购水源地与入境游客议题在 X 爆发激辩并公开宣告决裂。",
        "折射其当年“宁少十友莫树一敌”的狱后反思，在算法流量场的多巴胺刺激下再度经受考验。",
    ),
    (
        "MED-2026-LIVE",
        "tokeru-futatabi-2022",
        "2026-03-01",
        "「井川塾」线下活动 / YouTube / 政経電論TV",
        "2026 持续开展「井川塾」线下沙龙、史学部三国志讲座与巡回对谈",
        "进入 2026 年仍高强度活跃于 YouTube 主频道（30 万+ 订阅）、《政経電論TV》、Niconico 会员频道及《井川塾》（含三国志史学部、与野口健无台本对谈、令和之虎经营塾、年末大感谢祭），彻底完成向争议型政经自媒体人的转型。",
        "跨度 15 年的公开轨迹证明：外部风暴结束后，一个人如何与自身追求高刺激的性格底色共处仍是漫长功课。",
    ),
]


SCIENCE_MAPPINGS_SEED = [
    (
        "SCI-L01",
        "tokeru-2013",
        "GPF-301",
        "L01",
        "控制错觉与赌徒谬误",
        "Ellen Langer (1975) 控制错觉实验（JPSP）；Tversky & Kahneman (1971) 小数定律",
        "井川迷信百家乐“波动规律”、大赌前斋戒沐浴、以为自己看懂了牌路",
        "把纯独立随机事件错当成可被技巧、仪式或“连开五把庄后该开闲”预测的规律。",
        "在实体经营里做对分析确实能提高胜率，但搬到每一手彼此独立的赌场牌桌上会完全失效。",
    ),
    (
        "SCI-L02",
        "tokeru-2013",
        "GPF-301",
        "L02",
        "前景理论、赌场钱效应与追损螺旋",
        "Kahneman & Tversky (1979) Econometrica；Thaler (1985/1999) House Money Effect；Henry Lesieur (1979) The Chase",
        "澳洲 100 万变 2000 万日元后的轻率加注；2011 年桌上堆着 20 亿日元（=2500 万美元=1.7 亿人民币）因背负暗债仍不收手",
        "刚赢大钱时把利润当“白捡的赌场钱”乱加注；一旦跌进亏损区，人从怕风险反转为敢拿身家赌翻盘，陷入越输越加码的追损螺旋。",
        "并非所有亏损区加仓都等于追损：实体资产在基本面未变时的纪律化再平衡，和负期望赌桌加倍押注有本质区别。",
    ),
    (
        "SCI-L03",
        "tokeru-2013",
        "GPF-301",
        "L03",
        "赌博成瘾三路径模型",
        "Blaszczynski & Nower (2002) Addiction 赌博障碍三路径模型",
        "井川兼具高自尊精英“控制感诅咒”、早熟享乐脱敏与 42 岁登顶后的高压空虚",
        "人走上病态赌博并非单一原因，而是行为条件化、情绪脆弱代偿与冲动寻求刺激三条路径叠加的结果。",
        "模型用于识别风险组合而非给人贴宿命标签，具备高刺激偏好不等于必然成瘾。",
    ),
    (
        "SCI-L04",
        "tokeru-2013",
        "GPF-301",
        "L04",
        "赌博易感性的双生子遗传度",
        "Wendy Slutske et al. (2010) Archives of General Psychiatry（4,764 人双生子研究，遗传度 49.2%）",
        "同样出入赌场，多数同阶层企业家玩两把即腻，井川却迅速滑向百亿失控",
        "赌博障碍易感性约有 49.2% 来自遗传特质（如冲动性与奖赏敏感度），男女无显著差异，遇上高压与高可得环境极易引爆。",
        "49.2% 是群体方差比例，不代表基因决定命运；隔离环境与物理阻断依然决定最终结局。",
    ),
    (
        "SCI-L05",
        "tokeru-2013",
        "GPF-301",
        "L05",
        "机器迷境、差一点就赢与无痛筹码",
        "Natasha Dow Schüll (2012)《运气的诱饵》；Clark et al. (2009) Neuron Near-Miss；Prelec & Loewenstein (1998) 支付痛感",
        "VIP 厅 10 秒慢挤牌、筹码替代现金、叠码仔签字即得 1 亿日元零息 Marker",
        "通过“差一点赢”激活与真赢相似的脑区，同时用筹码和签单剥离掏出现金时的肉痛感，让人不知不觉输掉天文数字。",
        "无痛支付在日常小额消费中提升效率，但一旦进入高波动、负期望场景，缺少肉痛感就是致命漏洞。",
    ),
    (
        "SCI-L06",
        "tokeru-2013",
        "GPF-301",
        "L06",
        "多巴胺预测误差、想要≠喜欢与药片致赌病例",
        "Wolfram Schultz (1997) Science；Robinson & Berridge (1993) Wanting ≠ Liking；Dodd et al. (2005) 帕金森药片病例；Anna Lembke (2021)《多巴胺国度》",
        "坐牢 3 年 2 个月听见囚号 2815 仍本能算百家乐点数；2018 年首尔重回牌桌",
        "多巴胺奖励的不是满足感，而是不确定悬念与强迫冲动（Wanting 与 Liking 走两条通路）；帕金森老人吃 D3 激动剂突然狂赌证明这不是单纯道德败坏。",
        "生理机制解释“为什么很难靠硬忍”，绝不构成免除法律与财务责任的借口。",
    ),
    (
        "SCI-L07",
        "tokeru-2013",
        "GPF-301",
        "L07",
        "脑岛开关、伏隔核抢跑、前额叶刹车与熬夜失灵",
        "Clark et al. (2014) PNAS 脑岛损伤；Kuhnen & Knutson (2005) Neuron 伏隔核抢跑；Bechara & Damasio (1994) 爱荷华任务；Venkatraman et al. (2007) SLEEP 熬夜实验",
        "新加坡滨海湾金沙通宵连战、最后 5 个月井喷抽血 60 亿日元（=7500 万美元=5.1 亿人民币）",
        "脑岛制造赌徒谬误与躯体警报，伏隔核比意识早两秒抢跑催促追高；通宵熬夜 24 小时后伏隔核更兴奋而脑岛痛感变钝，前额叶刹车彻底离线。",
        "实验室 fMRI 反映概率分布偏移，清醒状态下通过硬制度依然能先于冲动切断操作路径。",
    ),
    (
        "SCI-L08",
        "tokeru-futatabi-2022",
        "GPF-301",
        "L08",
        "交易室荷尔蒙：睾酮赢家效应与皮质醇踩踏",
        "John Coates & Joe Herbert (2008) PNAS；John Coates (2012)《冒险与直觉》（GPF-301 直接引用井川案例）",
        "首尔 4 天 3000 万变 9 亿后的连胜狂热，以及大王制纸权力危机期的猜忌与剧烈对抗",
        "连续获胜推高睾酮催生自信膨胀的“赢家效应”；长期不可控压力推高皮质醇，让人进入猜忌、短视或极端防御状态。",
        "激素波动放大风险偏好，但不会取代具体的公司治理漏洞与激励扭曲。",
    ),
    (
        "SCI-L10",
        "tokeru-2013",
        "GPF-301",
        "L10",
        "App 游戏化与高频操作损耗",
        "Barber, Huang, Odean & Schwarz (2022) JF Robinhood 实证；Barber & Odean (2000) 交易越勤亏得越多",
        "井川自己在《出所》中对比股市“ザラ場（盘中盯盘）”与赌场 VIP 厅的同构刺激",
        "把下注和交易做成低摩擦、高频反馈、随时可点开的游戏界面，会系统性诱发过度操作并让收益持续缩水。",
        "券商工具本身是中性的，决定它像投资还是像老虎机的是你的持有周期、杠杆倍数与看盘频率。",
    ),
    (
        "SCI-L11",
        "tokeru-2013",
        "GPF-301",
        "L11",
        "叠码仔账本与庄家隐形抽水结构",
        "VIP 厅 Junket 放水返点机制；对照 Kyle (1985) & Glosten-Milgrom (1985) 做市商与平台摩擦成本",
        "井川 VIP 累计流水超 1 兆日元（=125 亿美元=850 亿人民币），看似每手近五五开却必然被抽干",
        "哪怕百家乐庄闲表面优势微弱，只要叠码仔用零息授信和专车把你的累计流水放大到 1 兆日元，1% 左右的赌场优势就足以稳定吞掉百亿本金。",
        "金融市场做市商提供必要流动性，与赌场纯负和抽水不同，但散户在高频杠杆下的隐形磨损轨迹高度相似。",
    ),
    (
        "SCI-L13",
        "tokeru-futatabi-2022",
        "GPF-301",
        "L13",
        "遍历性生死线（吸收壁）与凯利公式",
        "Ole Peters (2019) Nature Physics 遍历性经济学；J. L. Kelly Jr. (1956) 凯利准则",
        "把不可再生的三代祖业控股权与自由身押上赌桌，最终触发“归零即出局”的吸收壁",
        "1000 个人各玩一次的平均回报，不等于 1 个人连续押重注 1000 次的轨迹；一旦碰上破产、坐牢或失去控股权这类吸收壁，后面再多好机会都与你无关。",
        "凯利公式只适用于存在严格正期望优势（Edge）的赌局；在负期望赌场里，数学最优仓位永远是零。",
    ),
    (
        "SCI-L14",
        "tokeru-2013",
        "GPF-301",
        "L14",
        "7 种上头（Tilt）拆解与职业熔断",
        "Jared Tendler (2011)《扑克心理游戏》；Maria Konnikova (2020)《最大的赌注》",
        "输红眼后不服气、认为“凭什么运气一直跟我作对”的复仇式加注与通宵死磕",
        "“上头”不是笼统的脾气差，而是不公平感、憎恨输钱、复仇心理等可被提前识别生理信号的故障，必须靠预设熔断离场而非硬扛。",
        "扑克与交易熔断能防单日失控，但前提是你在清醒时就把止损线写死并交由外部机制执行。",
    ),
    (
        "SCI-L15",
        "tokeru-2013",
        "GPF-301",
        "L15",
        "决策质量 × 结果好坏四象限（“蒙赢”陷阱）",
        "Annie Duke (2018)《对赌（Thinking in Bets）》；Nassim Taleb (2001)《随机漫步的傻瓜》",
        "毁掉井川的三次“烂决策蒙出好结果”：澳洲 100 万变 2000 万、当 10 块劳力士赢回 3000 万、首尔 3000 万变 9 亿",
        "最毒的陷阱不是一上来就输光，而是你做了坏决策却刚好撞上好运大赚——大脑会把这笔快钱错记成“可复制的高胜率绝招”。",
        "复盘必须把决策过程和短期结果分开打分，避免陷入“结果导向偏误（Resulting）”。",
    ),
    (
        "SCI-L16",
        "tokeru-futatabi-2022",
        "GPF-301",
        "L16",
        "反向防沉迷 6 条个人账户硬规矩",
        "Thaler & Sunstein (2008)《助推》；Gary Klein (2007) 事前验尸法（Pre-Mortem）",
        "将全书两册教训反推为普通人面对交易、杠杆与高刺激诱惑时的 6 条外部物理防线",
        "既然人类大脑硬件换不掉，就把赌场的无痛筹码、24 小时营业、零延迟全部倒过来用：装回实物肉痛感、夜间禁交易锁、下单冷却、信息降频、主仓隔离与大额事前验尸。",
        "规矩有效的前提是在头脑清醒时先配置好外部摩擦，别指望上头那一刻靠自觉遵守。",
    ),
]


EPISODES_SEED = [
    ("EP01", "tokeru-daio-paper", 1, "新加坡 48 小时：筹码是怎么把 20 亿变成塑料片的", "第一卷｜《熔ける》序章＋第一章前半", "L01,L02,L05,L07", "examples/tokeru-daio-paper/episodes/ep01_singapore_48_hours.md", ["examples/tokeru-daio-paper/assets/ep1_card1_funnel_2x.png", "examples/tokeru-daio-paper/assets/ep1_card3_hijack_2x.png"], "2011 年 5 月金沙 VIP 房连打 48 小时、150 万滚至 22 亿、2009 秋曾全回本与筹码脱敏失控。", "ready"),
    ("EP02", "tokeru-daio-paper", 2, "澳门叠码仔与“魔法时刻”：没有借条的借条，如何吞掉 3300 万港币", "第一卷｜《熔ける》第一章后半", "L01,L02,L08,L11", "examples/tokeru-daio-paper/episodes/ep02_macau_junket_and_magic_moment.md", ["examples/tokeru-daio-paper/assets/ep1_card2_prospect_2x.png"], "澳门银河帝国套房、叠码仔 K 氏、空账户过审、3300 万港币冷汗如煤焦油与“魔法时刻/波动法则”。", "ready"),
    ("EP03", "tokeru-daio-paper", 3, "爱媛老宅与暴君父亲：高尔夫球杆抽出的东大少爷", "第一卷｜《熔ける》第二章全章", "L03,L04", "examples/tokeru-daio-paper/episodes/ep03_ehime_tyrant_and_elite_shell.md", ["examples/tokeru-daio-paper/assets/ep2_card1_career_2x.png"], "1200 坪爱媛老宅、梦想当渔夫、5 岁弟弟躲树下离家出走、暴君父亲井川髙雄、筑驹与东大岁月。", "ready"),
    ("EP04", "tokeru-daio-paper", 4, "27 岁救火与“黑加班”：他曾经真的能把死公司拉回来", "第一卷｜《熔ける》第三章全章", "L01,L03", "examples/tokeru-daio-paper/episodes/ep04_turnaround_and_black_overtime.md", ["examples/tokeru-daio-paper/assets/ep04_card_turnaround_2x.png"], "三岛 50 万坪工厂、27 岁救活负债 900 亿名古屋纸浆、GOO.N 涨价、200 亿收宝洁 Attento 与黑加班。", "ready"),
    ("EP05", "tokeru-daio-paper", 5, "42 岁登顶与全能幻觉：阻击王子制纸，以及埋下的政变伏笔", "第一卷｜《熔ける》第四章全章", "L01,L03,L08", "examples/tokeru-daio-paper/episodes/ep05_reign_and_omnipotence_trap.md", ["examples/tokeru-daio-paper/assets/ep05_card_reign_2x.png", "examples/tokeru-daio-paper/assets/ep2_card2_poison_2x.png"], "2006 狙击王子敌意收购北越、42 岁接社长、雷曼断臂砍抄纸机、佐光伏笔与精英控制错觉。", "ready"),
    ("EP06", "tokeru-daio-paper", 6, "银座、满钻劳力士与多巴胺：从家族麻将到 10 块金表四五折典当", "第一卷｜《熔ける》第五章＋第六章", "L02,L05,L06,L15", "examples/tokeru-daio-paper/episodes/ep06_ginza_rolex_and_dopamine.md", ["examples/tokeru-daio-paper/assets/ep3_card1_escalation_2x.png", "examples/tokeru-daio-paper/assets/ep3_card2_poisons_2x.png"], "大一急性酒精中毒老父扛上七楼、银座与演艺圈往事、百元麻将升级至刷黑卡买 10 块劳力士典当。", "ready"),
    ("EP07", "tokeru-daio-paper", 7, "106.8 亿全账单：7 家法定子公司、3·11 当天的 2 亿，与演砸的 FX 谎言", "第二卷｜《熔ける》第七章前半＋调查报告", "L02,L11", "examples/tokeru-daio-paper/episodes/ep07_seven_subsidiaries_106_billion.md", ["examples/tokeru-daio-paper/assets/ep4_card1_7subs_2x.png"], "7 家法定合并子公司 26 笔 106.8 亿精确账单、3·11 借 2 亿、老父 3 月抓包与赤平制纸 9.07 引爆。", "ready"),
    ("EP08", "tokeru-daio-paper", 8, "谁在替百亿抽血放行？德勤审计、监事会与“一通电话”失守解剖", "第二卷｜公司治理与外部审计深潜", "L03,L11", "examples/tokeru-daio-paper/episodes/ep08_audit_and_governance_collapse.md", ["examples/tokeru-daio-paper/assets/ep08_card_audit_2x.png"], "逐层拆解子公司派驻社长、财务迂回、内部监事沉默与德勤审计为何 16 个月全程失明。", "ready"),
    ("EP09", "tokeru-daio-paper", 9, "特搜部与“人质司法”：酒店地库密谈、拒录口供，与 3 亿现金保释", "第二卷｜《熔ける》第七章后半＋日本司法生态", "L07,L14", "examples/tokeru-daio-paper/episodes/ep09_tokuso_and_hostage_justice.md", [], "ANA 与帝国酒店地库防尾随密谈、等高尔夫赛后 11.22 抓人、主动拒录口供、查玩具贵宾犬与 3 亿保释。", "ready"),
    ("EP10", "tokeru-daio-paper", 10, "灰烬与最残酷的自白：4 年实刑、打假佐野真一，与“大王 20 年只有痛苦”", "第二卷｜《熔ける》第八章＋终章", "L04,L07", "examples/tokeru-daio-paper/episodes/ep10_ashes_and_painful_confession.md", ["examples/tokeru-daio-paper/assets/ep4_card2_diagnosis_2x.png"], "东京地裁听 4 年实刑、打假佐野真一、三重精神科诊断、49.2% 遗传对照与“大王 20 年只有痛苦”自白。", "ready"),
    ("EP11", "tokeru-daio-paper", 11, "喜连川 2815 番：日本 PFI 民企监狱实验、图书工厂冻疮与暴瘦 14 公斤", "第二卷｜《熔ける》文库增补《出所》前半", "L06,L07", "examples/tokeru-daio-paper/episodes/ep11_kitsuregawa_2815_and_pfi_prison.md", ["examples/tokeru-daio-paper/assets/ep5_card1_prison_2x.png"], "囚号 2815 算百家乐、第 3 天洗毛巾挨罚、图书工厂 SECOM 漏查钞票、发绿猪肝瘦 14kg 与经济犯群像。", "ready"),
    ("EP12", "tokeru-daio-paper", 12, "2016.12.14 出狱夜：水晶香槟、国会赌场法案、日本博彩抽水与“绝不再犯”的毒誓", "第二卷｜《熔ける》文库增补《出所》后半", "L06,L10,L11", "examples/tokeru-daio-paper/episodes/ep12_release_night_and_broken_vow.md", ["examples/tokeru-daio-paper/assets/ep5_card2_relapse_2x.png"], "出狱夜喝水晶香槟恰逢国会通过赌场法案、1964 DRC、拆穿彩票 55% 抽水与亲笔立下“绝不再犯”毒誓。", "ready"),
    ("EP13", "tokeru-daio-paper", 13, "毒誓碎裂的 18 个月：3000 万冲进首尔华克山庄，四天狂翻 9 亿", "第三卷｜《熔ける 再び》序章～第 2 章", "L02,L06,L08", "examples/tokeru-daio-paper/episodes/ep13_walkerhill_four_days_900_million.md", ["examples/tokeru-daio-paper/assets/ep6_card1_again_2x.png"], "2018.06 提 3000 万冲首尔华克山庄四天狂翻 30 倍至近 9 亿，拆解跨境摩擦与 100 亿参照点幽灵。", "ready"),
    ("EP14", "tokeru-daio-paper", 14, "连打一月归零与“饱和消退”：为什么普通人绝学不来“赌腻戒赌”", "第三卷｜《熔ける 再び》第 3 章", "L02,L06,L15", "examples/tokeru-daio-paper/episodes/ep14_satiation_burnout_and_empathy_gap.md", ["examples/tokeru-daio-paper/assets/ep6_card2_satiation_2x.png"], "连打一月倒吐清零意外触发饱和消退，结合冷热共情鸿沟说明为何普通人绝不能模仿。", "ready"),
    ("EP15", "tokeru-daio-paper", 15, "十年股权暗战（上）：北越纪州吃下 21% 股份，与叔父井川俊高的倒戈", "第三卷｜《熔ける 再び》第 4～5 章", "L08,L13", "examples/tokeru-daio-paper/episodes/ep15_hokuetsu_and_uncle_betrayal.md", ["examples/tokeru-daio-paper/assets/ep7_card1_coup_2x.png"], "2011–2015 大王脱创业家清洗全纪录：北越成第一大股东、佐光收权与叔父井川俊高倒戈。", "ready"),
    ("EP16", "tokeru-daio-paper", 16, "十年股权暗战（下）：300 亿可转债突袭、88 亿诉讼与日本《公司法》判例", "第三卷｜《熔ける 再び》第 6 章＋东京地裁/高裁判例", "L11,L13", "examples/tokeru-daio-paper/episodes/ep16_30_billion_cb_and_corporate_law.md", ["examples/tokeru-daio-paper/assets/ep16_card_cb_war_2x.png"], "2015.09 突袭发 300 亿欧元日元 CB 稀释北越、88 亿董事索赔战与东京地裁→高裁→最高裁三审定谳。", "ready"),
    ("EP17", "tokeru-daio-paper", 17, "2019 老父绝笔与《熔ける日本の会社》：创业家族退场后的日本大企业病", "第三卷｜《熔ける 再び》第 7 章＋《熔ける日本の会社》", "L03,L08", "examples/tokeru-daio-paper/episodes/ep17_fathers_last_note_and_melting_japan.md", [], "2019.09.19 老父井川髙雄含恨离世与 2021 书房绝笔，结合《熔ける日本の会社》剖析日本大企业官僚病。", "ready"),
    ("EP18", "tokeru-daio-paper", 18, "大脑三区、双激素与数学死局：聪明人为什么会在牌桌上彻底断电", "第三卷｜神经科学、内分泌与遍历性总复盘", "L06,L07,L08,L13", "examples/tokeru-daio-paper/episodes/ep18_hijacked_brain_and_absorbing_barrier.md", ["examples/tokeru-daio-paper/assets/ep11_card_neuro_clean_2x.png"], "串联帕金森药片致赌、前额叶/脑岛/伏隔核三区、睾酮皮质醇双杀与遍历性“吸收壁”归零死局。", "ready"),
    ("EP19", "tokeru-daio-paper", 19, "跨案对照①：井川意高 × 水原一平——两代日语赌徒如何走进同一条死胡同", "第四卷｜跨案法医对照（2011 vs 2024—2025）", "L02,L05,L11", "examples/tokeru-daio-paper/episodes/ep19_ikawa_vs_mizuhara.md", ["examples/tokeru-daio-paper/assets/ep19_card_mizuhara_2x.png"], "对比大谷翔平前翻译水原一平 1700 万美元案与 2025.02 联邦判决，收录井川《集英社在线》亲口剖析。", "ready"),
    ("EP20", "tokeru-daio-paper", 20, "跨案对照②：澳门 VIP 厅 × 华尔街爆仓——巴林银行里森与 Archegos 比尔·黄", "第四卷｜全球金融史对照（1995 / 2011 / 2021）", "L01,L08,L13", "examples/tokeru-daio-paper/episodes/ep20_macau_vip_vs_wall_street.md", ["examples/tokeru-daio-paper/assets/ep20_card_wallstreet_2x.png"], "对比巴林银行里森 88888 账户亏 8.27 亿英镑与 Archegos 比尔·黄 1600 亿美元爆仓获刑 18 年。", "ready"),
    ("EP21", "tokeru-daio-paper", 21, "2022–2026 下半场：从造纸财阀三代到 30 万订阅网红与《井川塾》", "第四卷｜2022–2026 公开出版与自媒体矩阵", "L03,L10", "examples/tokeru-daio-paper/episodes/ep21_selfmedia_books_and_ikawa_juku.md", ["examples/tokeru-daio-paper/assets/ep12_card_selfmedia_2x.png"], "梳理 4 本新书、《Cyzo》夜世界专栏、YouTube 30 万订阅、《政経電論TV》与 2026《井川塾》线下沙龙。", "ready"),
    ("EP22", "tokeru-daio-paper", 22, "口无遮拦的代价：2025 大椿裕子 55 万败诉案，与昔日狱友堀江贵文公开决裂", "第四卷｜2025 公开司法判例与舆论场风波", "L08,L14", "examples/tokeru-daio-paper/episodes/ep22_otsubaki_lawsuit_and_horie_breakup.md", [], "2025.06 大椿裕子 55 万名誉侵权败诉与 2025.10.21 决裂堀江贵文，对照十年前“莫树一敌”祖训。", "ready"),
    ("EP23", "tokeru-daio-paper", 23, "零本金的多巴胺老虎机：从澳门牌桌、手机炒股到 X 平台的炎上成瘾", "第四卷｜算法社交媒体与现代交易心理", "L05,L10,L14", "examples/tokeru-daio-paper/episodes/ep23_algorithm_slot_machine.md", [], "剖析算法信息流与手机交易游戏化（Barber 2022）、伪装亏损与 7 种情绪上头，照见每个人的迷你澳门。", "ready"),
    ("EP24", "tokeru-daio-paper", 24, "收官工作坊：把赌场 6 套顺滑收割术倒过来用，留给普通人的 6 道“笨规矩”", "第四卷｜全书 24 集大收官与普通人防失控法则", "L15,L16", "examples/tokeru-daio-paper/episodes/ep24_six_dumb_rules_workshop.md", ["examples/tokeru-daio-paper/assets/ep12_card_six_rules_2x.png"], "以 Annie Duke 决策四象限与事前验尸法提炼 6 道物理隔离笨规矩，以“最不能信任的就是自己”收尾。", "ready"),
]


def load_tokeru_manifest_overlay() -> dict[int, dict]:
    """Load char counts and subheadings from local manifest.json if available."""
    if not LOCAL_MANIFEST_PATH.exists():
        return {}
    raw = json.loads(LOCAL_MANIFEST_PATH.read_text(encoding="utf-8"))
    return {int(item["idx"]): item for item in raw}


def export_all(conn: sqlite3.Connection) -> list[str]:
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    tables = [
        "books",
        "chapters",
        "external_dossiers",
        "public_media_timeline",
        "science_mappings",
        "episodes",
    ]
    summary = {"generated_at": now_iso(), "database": "data/deepread_vault.db", "tables": {}}
    written = []
    for tbl in tables:
        rows = [dict(r) for r in conn.execute(f"SELECT * FROM {tbl}")]
        out_path = EXPORT_DIR / f"{tbl}.json"
        out_path.write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
        summary["tables"][tbl] = len(rows)
        written.append(str(out_path.relative_to(ROOT)))

    summary_path = EXPORT_DIR / "vault_summary.json"
    summary_path.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    written.append(str(summary_path.relative_to(ROOT)))
    return written


def build_vault() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    ts = now_iso()

    try:
        conn.executescript(SCHEMA_SQL)

        # 1. books
        for row in BOOKS_SEED:
            conn.execute(
                """
                INSERT INTO books (
                    book_id, title_original, title_zh, author, publisher, publish_year,
                    edition_note, language, input_mode, chapter_count, subheading_count,
                    approx_chars, fx_baseline, copyright_boundary, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (*row, ts),
            )

        # 2. chapters (Book 1 overlaid from manifest.json if present + Book 2)
        manifest_overlay = load_tokeru_manifest_overlay()
        used_manifest = bool(manifest_overlay)

        for meta in TOKERU_CHAPTER_META:
            idx = meta["idx"]
            m = manifest_overlay.get(idx)
            title_orig = m["title"] if m else meta["title"]
            char_cnt = int(m["chars"]) if m else meta["chars"]
            subs = m["subs"] if m else meta["subs"]
            conn.execute(
                """
                INSERT INTO chapters (
                    chapter_id, book_id, seq_order, title_original, title_zh,
                    char_count, subheading_count, subheadings_json, factual_summary, key_anchors
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f"TK1-CH{idx:02d}",
                    "tokeru-2013",
                    idx,
                    title_orig,
                    meta["title_zh"],
                    char_cnt,
                    len(subs),
                    json.dumps(subs, ensure_ascii=False),
                    meta["summary"],
                    meta["anchors"],
                ),
            )

        for book_id, seq, title_orig, title_zh, summary, anchors in TOKERU_FUTATABI_CHAPTERS:
            conn.execute(
                """
                INSERT INTO chapters (
                    chapter_id, book_id, seq_order, title_original, title_zh,
                    char_count, subheading_count, subheadings_json, factual_summary, key_anchors
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f"TK2-CH{seq:02d}",
                    book_id,
                    seq,
                    title_orig,
                    title_zh,
                    None,
                    0,
                    "[]",
                    summary,
                    anchors,
                ),
            )

        # 3. external_dossiers
        conn.executemany(
            """
            INSERT INTO external_dossiers (
                dossier_id, book_id, event_date, category, entity_name,
                amount_jpy_oku, amount_tri_currency, source_authority, summary, cross_check_note
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            EXTERNAL_DOSSIERS_SEED,
        )

        # 4. public_media_timeline
        conn.executemany(
            """
            INSERT INTO public_media_timeline (
                event_id, book_id, event_date, channel_or_outlet,
                topic, summary, controversy_or_impact
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            PUBLIC_MEDIA_SEED,
        )

        # 5. science_mappings
        conn.executemany(
            """
            INSERT INTO science_mappings (
                mapping_id, book_id, course_ref, lesson_id, concept_name,
                primary_literature, book_anchor_event, plain_mechanism, boundary_note
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            SCIENCE_MAPPINGS_SEED,
        )

        # 6. episodes
        for ep in EPISODES_SEED:
            conn.execute(
                """
                INSERT INTO episodes (
                    episode_id, book_group, ep_number, title, covered_chapters,
                    linked_lessons, markdown_path, card_paths_json, summary, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    ep[0],
                    ep[1],
                    ep[2],
                    ep[3],
                    ep[4],
                    ep[5],
                    ep[6],
                    json.dumps(ep[7], ensure_ascii=False),
                    ep[8],
                    ep[9],
                ),
            )

        conn.commit()
        exported = export_all(conn)

        print(f"[OK] Built SQLite vault at: {DB_PATH}")
        print(f"[INFO] Local manifest.json overlay used: {used_manifest}")
        for tbl in [
            "books",
            "chapters",
            "external_dossiers",
            "public_media_timeline",
            "science_mappings",
            "episodes",
        ]:
            cnt = conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0]
            print(f"  - {tbl:22s}: {cnt} rows")
        print(f"[OK] Exported {len(exported)} JSON files to: {EXPORT_DIR}")
    finally:
        conn.close()


if __name__ == "__main__":
    build_vault()
